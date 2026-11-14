import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Filter,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { api } from "../services/api";
import { useAuth } from "../contexts";

type Project = {
  _id: string;
  name: string;
  description?: string;
  owner:
    | string
    | {
        _id: string;
        name: string;
        email: string;
      };
  members: Array<
    | string
    | {
        _id: string;
        name: string;
        email: string;
      }
  >;
};

type Task = {
  _id: string;
  title: string;
  description?: string;
  project: string | Project;
  assignedUser?:
    | string
    | {
        _id: string;
        name: string;
        email: string;
      }
    | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
};

type ProjectsResponse = {
  success: boolean;
  message: string;
  data: Project[];
};

type TasksResponse = {
  success: boolean;
  message: string;
  data: Task[];
};

type TaskResponse = {
  success: boolean;
  message: string;
  data: Task;
};

type TaskForm = {
  projectId: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: string;
  assignedUser: string;
};

type TaskDetailForm = {
  title: string;
  description: string;
  status: Task["status"];
  priority: Task["priority"];
  dueDate: string;
  assignedUser: string;
};

const toDateString = (value?: string | null): string => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const getAssignedEmail = (assignedUser: Task["assignedUser"]): string => {
  if (!assignedUser) return "";
  if (typeof assignedUser === "string") return assignedUser;

  return assignedUser.email;
};

export default function Tasks() {
  const { token } = useAuth();

  const { projectId: routeProjectId } = useParams();
  const [searchParams] = useSearchParams();
  const autoOpenedRef = useRef(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [buttonDisabled, setButtonDisabled] = useState(true);

  const [error, setError] = useState("");

  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [detailForm, setDetailForm] = useState<TaskDetailForm | null>(null);

  const [task, setTask] = useState<TaskForm>({
    projectId: "",
    title: "",
    description: "",
    priority: "MEDIUM",
    dueDate: "",
    assignedUser: "",
  });

  useEffect(() => {
    const loadProjects = async () => {
      if (!token) return;

      try {
        setLoading(true);
        setError("");

        const response = await api<ProjectsResponse>("/projects", {
          method: "GET",
          token,
        });

        setProjects(response.data);

        if (response.data.length > 0) {
          setSelectedProjectId(response.data[0]._id);
          setTask((prev) => ({
            ...prev,
            projectId: response.data[0]._id,
          }));
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load projects";

        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    loadProjects();
  }, [token]);

  useEffect(() => {
    const loadTasks = async () => {
      if (!token || !selectedProjectId) {
        setTasks([]);
        return;
      }

      try {
        setLoadingTasks(true);
        setError("");

        const response = await api<TasksResponse>(
          `/projects/${selectedProjectId}/tasks`,
          {
            method: "GET",
            token,
          },
        );

        setTasks(response.data);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load tasks";

        setError(message);
        toast.error(message);
      } finally {
        setLoadingTasks(false);
      }
    };

    loadTasks();
  }, [token, selectedProjectId]);

  useEffect(() => {
    const valid = task.projectId.trim() !== "" && task.title.trim().length >= 2;

    setButtonDisabled(!valid);
  }, [task.projectId, task.title]);

  useEffect(() => {
    if (!routeProjectId || projects.length === 0) return;

    const exists = projects.some((item) => item._id === routeProjectId);

    if (!exists) return;

    setSelectedProjectId(routeProjectId);

    setTask((prev) =>
      prev.projectId === routeProjectId
        ? prev
        : { ...prev, projectId: routeProjectId },
    );
  }, [routeProjectId, projects]);

  useEffect(() => {
    if (autoOpenedRef.current) return;
    if (searchParams.get("new") !== "1") return;
    if (loading || projects.length === 0) return;

    autoOpenedRef.current = true;
    openCreateModal();
  }, [searchParams, loading, projects]);

  const selectedProject = useMemo(
    () => projects.find((project) => project._id === selectedProjectId),
    [projects, selectedProjectId],
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((item) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        item.title.toLowerCase().includes(searchValue) ||
        item.description?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" || item.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const stats = useMemo(() => {
    return {
      total: tasks.length,
      todo: tasks.filter((item) => item.status === "TODO").length,
      progress: tasks.filter((item) => item.status === "IN_PROGRESS").length,
      done: tasks.filter((item) => item.status === "DONE").length,
    };
  }, [tasks]);

  const openCreateModal = () => {
    setTask({
      projectId: selectedProjectId,
      title: "",
      description: "",
      priority: "MEDIUM",
      dueDate: "",
      assignedUser: "",
    });

    setShowModal(true);
  };

  const closeModal = () => {
    if (loadingAction) return;

    setShowModal(false);
  };

  const openTaskDetails = (item: Task) => {
    setDetailTask(item);
    setDetailForm({
      title: item.title,
      description: item.description ?? "",
      status: item.status,
      priority: item.priority,
      dueDate: toDateString(item.dueDate),
      assignedUser: getAssignedEmail(item.assignedUser),
    });
  };

  const closeTaskDetails = () => {
    if (loadingAction) return;

    setDetailTask(null);
    setDetailForm(null);
  };

  const onCreateTask = async () => {
    if (buttonDisabled || !token) return;

    try {
      setLoadingAction(true);

      const body = {
        title: task.title.trim(),
        description: task.description.trim(),
        priority: task.priority,
        dueDate: task.dueDate || undefined,
        ...(task.assignedUser.trim()
          ? {
              assignedUser: task.assignedUser.trim(),
            }
          : {}),
      };

      const response = await api<TaskResponse>(
        `/projects/${task.projectId}/tasks`,
        {
          method: "POST",
          token,
          body: JSON.stringify(body),
        },
      );

      if (task.projectId === selectedProjectId) {
        setTasks((prev) => [response.data, ...prev]);
      }

      toast.success("Task created successfully");

      setShowModal(false);

      setTask({
        projectId: selectedProjectId,
        title: "",
        description: "",
        priority: "MEDIUM",
        dueDate: "",
        assignedUser: "",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create task";

      toast.error(message);
    } finally {
      setLoadingAction(false);
    }
  };

  const onSaveDetails = async () => {
    if (!token || !detailTask || !detailForm) return;

    if (detailForm.title.trim().length < 2) {
      toast.error("Task title must be at least 2 characters");
      return;
    }

    try {
      setLoadingAction(true);

      const projectId =
        typeof detailTask.project === "string"
          ? detailTask.project
          : detailTask.project._id;

      const body = {
        title: detailForm.title.trim(),
        description: detailForm.description.trim(),
        status: detailForm.status,
        priority: detailForm.priority,
        dueDate: detailForm.dueDate || null,
        assignedUser: detailForm.assignedUser.trim() || null,
      };

      const response = await api<TaskResponse>(
        `/projects/${projectId}/tasks/${detailTask._id}`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify(body),
        },
      );

      setTasks((prev) =>
        prev.map((item) =>
          item._id === detailTask._id ? response.data : item,
        ),
      );

      setDetailTask(response.data);
      setDetailForm({
        title: response.data.title,
        description: response.data.description ?? "",
        status: response.data.status,
        priority: response.data.priority,
        dueDate: toDateString(response.data.dueDate),
        assignedUser: getAssignedEmail(response.data.assignedUser),
      });

      toast.success("Task updated successfully");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update task";

      toast.error(message);
    } finally {
      setLoadingAction(false);
    }
  };

  const updateTaskStatus = async (
    taskItem: Task,
    nextStatus: Task["status"],
  ) => {
    if (!token) return;

    try {
      const projectId =
        typeof taskItem.project === "string"
          ? taskItem.project
          : taskItem.project._id;

      const response = await api<TaskResponse>(
        `/projects/${projectId}/tasks/${taskItem._id}`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({
            status: nextStatus,
          }),
        },
      );

      setTasks((prev) =>
        prev.map((item) => (item._id === taskItem._id ? response.data : item)),
      );

      toast.success("Task status updated");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update task";

      toast.error(message);
    }
  };

  const deleteTask = async (taskItem: Task): Promise<boolean> => {
    if (!token) return false;

    try {
      setLoadingAction(true);

      const projectId =
        typeof taskItem.project === "string"
          ? taskItem.project
          : taskItem.project._id;

      await api(`/projects/${projectId}/tasks/${taskItem._id}`, {
        method: "DELETE",
        token,
      });

      setTasks((prev) => prev.filter((item) => item._id !== taskItem._id));

      toast.success("Task deleted");

      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to delete task";

      toast.error(message);

      return false;
    } finally {
      setLoadingAction(false);
    }
  };

  const onDeleteFromDetails = async () => {
    if (!detailTask) return;

    const deleted = await deleteTask(detailTask);

    if (deleted) {
      setDetailTask(null);
      setDetailForm(null);
    }
  };

  const getAssignedName = (assignedUser: Task["assignedUser"]) => {
    if (!assignedUser) return "Unassigned";

    if (typeof assignedUser === "string") {
      return assignedUser.slice(0, 8);
    }

    return assignedUser.name;
  };

  const getStatusIcon = (status: Task["status"]) => {
    if (status === "DONE") {
      return <CheckCircle2 size={17} />;
    }

    if (status === "IN_PROGRESS") {
      return <Clock3 size={17} />;
    }

    return <Circle size={17} />;
  };

  const getNextStatus = (status: Task["status"]): Task["status"] => {
    if (status === "TODO") return "IN_PROGRESS";
    if (status === "IN_PROGRESS") return "DONE";

    return "TODO";
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white">
        <div className="flex min-h-screen items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-cyan-400" />
            <p className="text-sm text-slate-400">Loading your workspace...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 top-20 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute right-0 top-0 h-[30rem] w-[30rem] rounded-full bg-violet-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <Link
            to="/dashboard"
            className="group inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 backdrop-blur-xl transition hover:border-cyan-400/20 hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft
              size={17}
              className="transition-transform group-hover:-translate-x-1"
            />
            Dashboard
          </Link>
        </header>

        <section className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-cyan-300 backdrop-blur-xl">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              TASK WORKSPACE
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
              Keep work moving.
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
              Plan, prioritize and ship every task without losing momentum.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            disabled={projects.length === 0}
            className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-3 font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:-translate-y-0.5 hover:shadow-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={19} className="transition group-hover:rotate-90" />
            New Task
          </button>
        </section>

        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {projects.length === 0 ? (
          <section className="glass rounded-3xl border border-white/10 p-10 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5">
              <Circle className="text-slate-500" size={30} />
            </div>

            <h2 className="text-xl font-bold">No projects available</h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Create a project first before creating and managing tasks.
            </p>
          </section>
        ) : (
          <>
            <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "All Tasks",
                  value: stats.total,
                  icon: Circle,
                },
                {
                  label: "To Do",
                  value: stats.todo,
                  icon: Circle,
                },
                {
                  label: "In Progress",
                  value: stats.progress,
                  icon: Clock3,
                },
                {
                  label: "Completed",
                  value: stats.done,
                  icon: CheckCircle2,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="glass glass-hover rounded-3xl border border-white/10 p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">
                        {item.label}
                      </span>

                      <Icon size={18} className="text-cyan-300" />
                    </div>

                    <p className="mt-4 text-3xl font-black">{item.value}</p>
                  </div>
                );
              })}
            </section>

            <section className="glass mb-6 rounded-3xl border border-white/10 p-4 sm:p-5">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                <div className="relative flex-1">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search tasks..."
                    className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                  />
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <select
                    value={selectedProjectId}
                    onChange={(event) => {
                      setSelectedProjectId(event.target.value);

                      setTask((prev) => ({
                        ...prev,
                        projectId: event.target.value,
                      }));
                    }}
                    className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/40"
                  >
                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/40"
                  >
                    <option value="ALL">All Status</option>
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>

                  <select
                    value={priorityFilter}
                    onChange={(event) => setPriorityFilter(event.target.value)}
                    className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/40"
                  >
                    <option value="ALL">All Priority</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <Filter size={14} />
                Showing {filteredTasks.length} of {tasks.length} tasks
                {selectedProject && (
                  <span className="text-cyan-400">
                    {" "}
                    · {selectedProject.name}
                  </span>
                )}
              </div>
            </section>

            {loadingTasks ? (
              <section className="glass rounded-3xl border border-white/10 p-12">
                <div className="flex flex-col items-center justify-center gap-4">
                  <Loader2 size={30} className="animate-spin text-cyan-400" />
                  <p className="text-sm text-slate-400">Loading tasks...</p>
                </div>
              </section>
            ) : filteredTasks.length === 0 ? (
              <section className="glass rounded-3xl border border-white/10 p-12 text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5">
                  <Search size={28} className="text-slate-500" />
                </div>

                <h2 className="text-xl font-bold">No tasks found</h2>

                <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                  Try changing your filters or create a new task for this
                  project.
                </p>
              </section>
            ) : (
              <section className="space-y-3">
                {filteredTasks.map((item) => (
                  <article
                    key={item._id}
                    onClick={() => openTaskDetails(item)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;

                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openTaskDetails(item);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Open details for ${item.title}`}
                    className="glass glass-hover group cursor-pointer rounded-3xl border border-white/10 p-5 transition hover:border-cyan-400/30 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              updateTaskStatus(
                                item,
                                getNextStatus(item.status),
                              );
                            }}
                            className="rounded-xl border border-white/10 bg-white/5 p-2 text-cyan-300 transition hover:bg-cyan-400/10"
                            title="Move to next status"
                          >
                            {getStatusIcon(item.status)}
                          </button>

                          <h2
                            className={`truncate text-lg font-bold ${
                              item.status === "DONE"
                                ? "text-slate-500 line-through"
                                : "text-white"
                            }`}
                          >
                            {item.title}
                          </h2>
                        </div>

                        {item.description && (
                          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                            {item.description}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                              item.status === "DONE"
                                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                : item.status === "IN_PROGRESS"
                                  ? "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                                  : "border-white/10 bg-white/5 text-slate-300"
                            }`}
                          >
                            {item.status.replace("_", " ")}
                          </span>

                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                              item.priority === "HIGH"
                                ? "border-red-400/20 bg-red-400/10 text-red-300"
                                : item.priority === "MEDIUM"
                                  ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
                                  : "border-blue-400/20 bg-blue-400/10 text-blue-300"
                            }`}
                          >
                            {item.priority}
                          </span>

                          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                            {getAssignedName(item.assignedUser)}
                          </span>

                          {item.dueDate && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                              <CalendarDays size={13} />
                              {new Date(item.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 lg:opacity-70 lg:transition lg:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openTaskDetails(item);
                          }}
                          className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:border-cyan-400/20 hover:bg-cyan-400/10 hover:text-cyan-300"
                          title="View & edit details"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            updateTaskStatus(item, getNextStatus(item.status));
                          }}
                          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/20 hover:bg-cyan-400/10 hover:text-cyan-300"
                        >
                          {item.status === "TODO"
                            ? "Start"
                            : item.status === "IN_PROGRESS"
                              ? "Complete"
                              : "Reopen"}
                        </button>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            deleteTask(item);
                          }}
                          disabled={loadingAction}
                          className="rounded-xl border border-red-400/10 bg-red-400/5 p-2 text-red-300 transition hover:bg-red-400/10 disabled:opacity-40"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="glass animate-fade-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 p-6 shadow-2xl shadow-black/50 sm:p-8">
            <div className="mb-7 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 text-xs font-bold tracking-[0.2em] text-cyan-400">
                  CREATE TASK
                </div>

                <h2 className="text-2xl font-black">
                  Add something worth shipping.
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedProject?.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Task title
                </label>

                <input
                  value={task.title}
                  onChange={(event) =>
                    setTask({
                      ...task,
                      title: event.target.value,
                    })
                  }
                  placeholder="e.g. Design authentication flow"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Description
                </label>

                <textarea
                  value={task.description}
                  onChange={(event) =>
                    setTask({
                      ...task,
                      description: event.target.value,
                    })
                  }
                  rows={4}
                  placeholder="What needs to be done?"
                  className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Priority
                  </label>

                  <select
                    value={task.priority}
                    onChange={(event) =>
                      setTask({
                        ...task,
                        priority: event.target.value as TaskForm["priority"],
                      })
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3.5 text-sm outline-none focus:border-cyan-400/40"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Due date
                  </label>

                  <input
                    type="date"
                    value={task.dueDate}
                    onChange={(event) =>
                      setTask({
                        ...task,
                        dueDate: event.target.value,
                      })
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3.5 text-sm outline-none focus:border-cyan-400/40"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Assigned user email
                </label>

                <input
                  type="email"
                  value={task.assignedUser}
                  onChange={(event) =>
                    setTask({
                      ...task,
                      assignedUser: event.target.value,
                    })
                  }
                  placeholder="Optional user email"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                />

                <p className="mt-2 text-xs text-slate-600">
                  Leave empty if the task should remain unassigned. The user
                  must be a member of this project.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={loadingAction}
                className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onCreateTask}
                disabled={buttonDisabled || loadingAction}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loadingAction && (
                  <Loader2 size={17} className="animate-spin" />
                )}

                {loadingAction ? "Creating..." : "Create Task"}
              </button>
            </div>
          </div>
        </div>
      )}

      {detailTask && detailForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
          onClick={closeTaskDetails}
        >
          <div
            className="glass animate-fade-in max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/10 p-6 shadow-2xl shadow-black/50 sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-7 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 text-xs font-bold tracking-[0.2em] text-cyan-400">
                  TASK DETAILS
                </div>

                <h2 className="text-2xl font-black">Full task overview.</h2>

                <p className="mt-1 text-sm text-slate-500">
                  {typeof detailTask.project === "string"
                    ? (selectedProject?.name ?? "Project")
                    : detailTask.project.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeTaskDetails}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  detailForm.status === "DONE"
                    ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                    : detailForm.status === "IN_PROGRESS"
                      ? "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                      : "border-white/10 bg-white/5 text-slate-300"
                }`}
              >
                {detailForm.status.replace("_", " ")}
              </span>

              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  detailForm.priority === "HIGH"
                    ? "border-red-400/20 bg-red-400/10 text-red-300"
                    : detailForm.priority === "MEDIUM"
                      ? "border-amber-400/20 bg-amber-400/10 text-amber-300"
                      : "border-blue-400/20 bg-blue-400/10 text-blue-300"
                }`}
              >
                {detailForm.priority}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                <UserRound size={13} />
                {detailForm.assignedUser.trim() || "Unassigned"}
              </span>

              {detailForm.dueDate && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                  <CalendarDays size={13} />
                  {new Date(
                    `${detailForm.dueDate}T00:00:00`,
                  ).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Task title
                </label>

                <input
                  value={detailForm.title}
                  onChange={(event) =>
                    setDetailForm({
                      ...detailForm,
                      title: event.target.value,
                    })
                  }
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-lg font-bold outline-none transition focus:border-cyan-400/40 focus:bg-white/[0.07]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Description
                </label>

                <textarea
                  value={detailForm.description}
                  onChange={(event) =>
                    setDetailForm({
                      ...detailForm,
                      description: event.target.value,
                    })
                  }
                  rows={4}
                  placeholder="What needs to be done?"
                  className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Status
                  </label>

                  <select
                    value={detailForm.status}
                    onChange={(event) =>
                      setDetailForm({
                        ...detailForm,
                        status: event.target.value as Task["status"],
                      })
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3.5 text-sm outline-none focus:border-cyan-400/40"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Priority
                  </label>

                  <select
                    value={detailForm.priority}
                    onChange={(event) =>
                      setDetailForm({
                        ...detailForm,
                        priority: event.target.value as Task["priority"],
                      })
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3.5 text-sm outline-none focus:border-cyan-400/40"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Due date
                  </label>

                  <input
                    type="date"
                    value={detailForm.dueDate}
                    onChange={(event) =>
                      setDetailForm({
                        ...detailForm,
                        dueDate: event.target.value,
                      })
                    }
                    className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3.5 text-sm outline-none focus:border-cyan-400/40"
                  />

                  <p className="mt-2 text-xs text-slate-600">
                    Clear the date to remove the due date.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Assigned user email
                  </label>

                  <input
                    type="email"
                    value={detailForm.assignedUser}
                    onChange={(event) =>
                      setDetailForm({
                        ...detailForm,
                        assignedUser: event.target.value,
                      })
                    }
                    placeholder="Optional user email"
                    className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                  />

                  <p className="mt-2 text-xs text-slate-600">
                    Leave empty to unassign. The user must be a member of this
                    project.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-500">
              <span>
                Created: {new Date(detailTask.createdAt).toLocaleString()}
              </span>

              <span>
                Updated: {new Date(detailTask.updatedAt).toLocaleString()}
              </span>
            </div>

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onDeleteFromDetails}
                disabled={loadingAction}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-400/20 bg-red-400/5 px-5 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-400/10 disabled:opacity-40"
              >
                <Trash2 size={16} />
                Delete task
              </button>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={closeTaskDetails}
                  disabled={loadingAction}
                  className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={onSaveDetails}
                  disabled={loadingAction}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {loadingAction ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
