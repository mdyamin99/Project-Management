import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { api } from "../services/api";
import { useAuth } from "../contexts";

type ProjectMember = {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

type Project = {
  _id: string;
  name: string;
  description: string;
  owner: string | ProjectMember;
  members: ProjectMember[];
  createdAt: string;
  updatedAt: string;
};

type TaskUser = {
  _id: string;
  name: string;
  email: string;
};

type Task = {
  _id: string;
  title: string;
  description: string;
  project: string;
  assignedUser?: string | TaskUser | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
};

type CommentAuthor = {
  _id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

type Comment = {
  _id: string;
  content: string;
  task: string;
  author: string | CommentAuthor;
  createdAt: string;
  updatedAt: string;
};

type CommentsMap = Record<string, Comment[]>;

const SERVER_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function resolveAvatarUrl(url?: string | null) {
  if (!url) return "";

  return url.startsWith("http") ? url : `${SERVER_ORIGIN}${url}`;
}

export default function ProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [comments, setComments] = useState<CommentsMap>({});

  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const [memberUserId, setMemberUserId] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [addingComment, setAddingComment] = useState<string | null>(null);
  const [deletingComment, setDeletingComment] = useState<string | null>(null);

  const [deletingProject, setDeletingProject] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [updatingProject, setUpdatingProject] = useState(false);

  const ownerId =
    project &&
    (typeof project.owner === "string" ? project.owner : project.owner._id);

  const isOwner = ownerId === user?.id;

  const getProject = async () => {
    if (!projectId || !token) {
      return;
    }

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Project;
      }>(`/projects/${projectId}`, {
        method: "GET",
        token,
      });

      setProject(response.data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load project",
      );

      navigate("/projects");
    }
  };

  const getTasks = async () => {
    if (!projectId || !token) {
      return;
    }

    setTasksLoading(true);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Task[];
      }>(`/projects/${projectId}/tasks`, {
        method: "GET",
        token,
      });

      setTasks(response.data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load tasks",
      );
    } finally {
      setTasksLoading(false);
    }
  };

  const getComments = async () => {
    if (!projectId || !token || tasks.length === 0) {
      return;
    }

    setCommentsLoading(true);

    try {
      const results = await Promise.all(
        tasks.map(async (task) => {
          const response = await api<{
            success: boolean;
            message: string;
            data: Comment[];
          }>(`/projects/${projectId}/tasks/${task._id}/comments`, {
            method: "GET",
            token,
          });

          return {
            taskId: task._id,
            comments: response.data,
          };
        }),
      );

      const commentsData: CommentsMap = {};

      results.forEach((item) => {
        commentsData[item.taskId] = item.comments;
      });

      setComments(commentsData);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load comments",
      );
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    const loadProject = async () => {
      setLoading(true);
      await getProject();
      setLoading(false);
    };

    loadProject();
  }, [projectId, token]);

  useEffect(() => {
    if (project) {
      getTasks();
    }
  }, [project?._id, token]);

  useEffect(() => {
    if (tasks.length > 0) {
      getComments();
    }
  }, [tasks, projectId, token]);

  const handleAddMember = async () => {
    if (!projectId || !token) {
      return;
    }

    if (!memberUserId.trim()) {
      toast.error("Please enter an email or user ID");
      return;
    }

    setAddingMember(true);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Project;
      }>(`/projects/${projectId}/members`, {
        method: "POST",
        token,
        body: JSON.stringify({
          userId: memberUserId.trim(),
        }),
      });

      setProject(response.data);
      setMemberUserId("");

      toast.success(response.message || "Member added successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add member",
      );
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!projectId || !token) {
      return;
    }

    if (!window.confirm("Are you sure you want to remove this member?")) {
      return;
    }

    setRemovingMemberId(memberId);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Project;
      }>(`/projects/${projectId}/members`, {
        method: "DELETE",
        token,
        body: JSON.stringify({
          userId: memberId,
        }),
      });

      setProject(response.data);

      toast.success(response.message || "Member removed successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to remove member",
      );
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleAddComment = async (taskId: string) => {
    if (!projectId || !token) {
      return;
    }

    const content = commentText[taskId]?.trim();

    if (!content) {
      toast.error("Please write a comment");
      return;
    }

    setAddingComment(taskId);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Comment;
      }>(`/projects/${projectId}/tasks/${taskId}/comments`, {
        method: "POST",
        token,
        body: JSON.stringify({
          content,
        }),
      });

      setComments((previous) => ({
        ...previous,
        [taskId]: [...(previous[taskId] || []), response.data],
      }));

      setCommentText((previous) => ({
        ...previous,
        [taskId]: "",
      }));

      toast.success(response.message || "Comment added successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to add comment",
      );
    } finally {
      setAddingComment(null);
    }
  };

  const handleDeleteComment = async (taskId: string, commentId: string) => {
    if (!projectId || !token) {
      return;
    }

    if (!window.confirm("Delete this comment?")) {
      return;
    }

    setDeletingComment(commentId);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: null;
      }>(`/projects/${projectId}/tasks/${taskId}/comments/${commentId}`, {
        method: "DELETE",
        token,
      });

      setComments((previous) => ({
        ...previous,
        [taskId]: (previous[taskId] || []).filter(
          (comment) => comment._id !== commentId,
        ),
      }));

      toast.success(response.message || "Comment deleted successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete comment",
      );
    } finally {
      setDeletingComment(null);
    }
  };

  const handleDeleteProject = async () => {
    if (!projectId || !token) {
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to delete this project? This action cannot be undone.",
      )
    ) {
      return;
    }

    setDeletingProject(true);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Project;
      }>(`/projects/${projectId}`, {
        method: "DELETE",
        token,
      });

      toast.success(response.message || "Project deleted successfully");

      navigate("/projects");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete project",
      );
    } finally {
      setDeletingProject(false);
    }
  };

  const openEditModal = () => {
    if (!project) {
      return;
    }

    setEditName(project.name);
    setEditDescription(project.description || "");
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    if (updatingProject) {
      return;
    }

    setShowEditModal(false);
  };

  const handleUpdateProject = async () => {
    if (!projectId || !token) {
      return;
    }

    if (editName.trim().length < 2) {
      toast.error("Project name must be at least 2 characters");
      return;
    }

    setUpdatingProject(true);

    try {
      const response = await api<{
        success: boolean;
        message: string;
        data: Project;
      }>(`/projects/${projectId}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim(),
        }),
      });

      setProject(response.data);
      setShowEditModal(false);

      toast.success(response.message || "Project updated successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update project",
      );
    } finally {
      setUpdatingProject(false);
    }
  };

  const getTaskStatusClass = (status: Task["status"]) => {
    if (status === "DONE") {
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    }

    if (status === "IN_PROGRESS") {
      return "border-blue-400/20 bg-blue-400/10 text-blue-300";
    }

    return "border-white/10 bg-white/5 text-white/60";
  };

  const getPriorityClass = (priority: Task["priority"]) => {
    if (priority === "HIGH") {
      return "text-red-300";
    }

    if (priority === "MEDIUM") {
      return "text-amber-300";
    }

    return "text-emerald-300";
  };

  const getAssignedUserName = (assignedUser?: string | TaskUser | null) => {
    if (!assignedUser) {
      return "Unassigned";
    }

    if (typeof assignedUser === "string") {
      return assignedUser;
    }

    return assignedUser.name;
  };

  const getAuthorName = (author: string | CommentAuthor) => {
    if (typeof author === "string") {
      return author;
    }

    return author.name;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-white/60">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading project...
        </div>
      </div>
    );
  }

  if (!project) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/projects"
            className="group inline-flex w-fit items-center gap-2 text-sm text-white/50 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
            Back to Projects
          </Link>

          {isOwner && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
              >
                <Pencil className="h-4 w-4" />
                Edit Project
              </button>

              <button
                type="button"
                onClick={handleDeleteProject}
                disabled={deletingProject}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:border-red-400/40 hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingProject ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Delete Project
              </button>
            </div>
          )}
        </div>

        <section className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="mb-4 flex items-center gap-2 text-sm font-medium text-blue-300">
                <FolderKanban className="h-4 w-4" />
                Project Workspace
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-medium text-blue-300">
                  Project
                </span>

                {isOwner && (
                  <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                    Owner
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {project.name}
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-7 text-white/50 sm:text-base">
                {project.description || "No project description provided."}
              </p>
            </div>

            <Link
              to={`/projects/${project._id}/tasks`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:-translate-y-0.5 hover:bg-white/90"
            >
              <ClipboardList className="h-4 w-4" />
              View Tasks
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="mb-3 flex items-center gap-2 text-white/40">
                <Users className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wider">
                  Team Members
                </span>
              </div>

              <p className="text-2xl font-bold">{project.members.length}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="mb-3 flex items-center gap-2 text-white/40">
                <CalendarDays className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wider">
                  Created
                </span>
              </div>

              <p className="text-sm font-semibold">
                {new Date(project.createdAt).toLocaleDateString()}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
              <div className="mb-3 flex items-center gap-2 text-white/40">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wider">
                  Last Updated
                </span>
              </div>

              <p className="text-sm font-semibold">
                {new Date(project.updatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-8 xl:grid-cols-[1.5fr_1fr]">
          <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-blue-300" />
                  <h2 className="text-xl font-bold">Task List</h2>
                </div>

                <p className="mt-1 text-sm text-white/40">
                  {tasks.length} tasks in this project
                </p>
              </div>

              <Link
                to={`/projects/${project._id}/tasks`}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                Manage Tasks
              </Link>
            </div>

            {tasksLoading ? (
              <div className="flex items-center justify-center py-16 text-white/40">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading tasks...
              </div>
            ) : tasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-black/10 py-14 text-center">
                <ClipboardList className="mx-auto h-10 w-10 text-white/20" />
                <p className="mt-4 text-sm font-medium text-white/50">
                  No tasks found.
                </p>

                <Link
                  to={`/projects/${project._id}/tasks?new=1`}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black"
                >
                  <Plus className="h-4 w-4" />
                  Create Task
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {tasks.map((task) => (
                  <div
                    key={task._id}
                    className="rounded-2xl border border-white/10 bg-black/20 p-5 transition hover:border-white/20 hover:bg-black/30"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <h3 className="font-semibold text-white">
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="mt-2 text-sm leading-6 text-white/40">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${getTaskStatusClass(
                              task.status,
                            )}`}
                          >
                            {task.status.replace("_", " ")}
                          </span>

                          <span
                            className={`rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium ${getPriorityClass(
                              task.priority,
                            )}`}
                          >
                            {task.priority}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/40">
                        <span>
                          Assigned:{" "}
                          <span className="text-white/70">
                            {getAssignedUserName(task.assignedUser)}
                          </span>
                        </span>

                        {task.dueDate && (
                          <span>
                            Due:{" "}
                            <span className="text-white/70">
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="border-t border-white/10 pt-4">
                        <div className="mb-3 flex items-center gap-2">
                          <MessageCircle className="h-4 w-4 text-white/40" />
                          <span className="text-sm font-medium text-white/70">
                            Comments
                          </span>

                          <span className="text-xs text-white/30">
                            {(comments[task._id] || []).length}
                          </span>
                        </div>

                        {commentsLoading ? (
                          <div className="text-xs text-white/30">
                            Loading comments...
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(comments[task._id] || []).map((comment) => {
                              const authorAvatar =
                                typeof comment.author === "string"
                                  ? ""
                                  : resolveAvatarUrl(comment.author.avatarUrl);

                              return (
                                <div
                                  key={comment._id}
                                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                      <div className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500/30 to-purple-500/30 text-[11px] font-bold text-white/70">
                                        {getAuthorName(comment.author)
                                          .charAt(0)
                                          .toUpperCase()}

                                        {authorAvatar && (
                                          <img
                                            src={authorAvatar}
                                            alt={getAuthorName(comment.author)}
                                            className="absolute inset-0 h-full w-full object-cover"
                                            onError={(event) => {
                                              event.currentTarget.style.display =
                                                "none";
                                            }}
                                          />
                                        )}
                                      </div>

                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-medium text-white/70">
                                          {getAuthorName(comment.author)}
                                        </p>

                                        <p className="text-[10px] text-white/25">
                                          {new Date(
                                            comment.createdAt,
                                          ).toLocaleString()}
                                        </p>
                                      </div>
                                    </div>

                                    {(typeof comment.author === "string"
                                      ? comment.author === user?.id
                                      : comment.author._id === user?.id) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteComment(
                                            task._id,
                                            comment._id,
                                          )
                                        }
                                        disabled={
                                          deletingComment === comment._id
                                        }
                                        className="rounded-lg p-1.5 text-white/30 transition hover:bg-red-400/10 hover:text-red-300 disabled:opacity-50"
                                      >
                                        {deletingComment === comment._id ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <Trash2 className="h-3.5 w-3.5" />
                                        )}
                                      </button>
                                    )}
                                  </div>

                                  <p className="mt-2 text-sm leading-6 text-white/60">
                                    {comment.content}
                                  </p>
                                </div>
                              );
                            })}

                            {(comments[task._id] || []).length === 0 && (
                              <p className="text-xs text-white/30">
                                No comments yet.
                              </p>
                            )}

                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={commentText[task._id] || ""}
                                onChange={(event) =>
                                  setCommentText((previous) => ({
                                    ...previous,
                                    [task._id]: event.target.value,
                                  }))
                                }
                                onKeyDown={(event) => {
                                  if (
                                    event.key === "Enter" &&
                                    !event.shiftKey
                                  ) {
                                    event.preventDefault();
                                    handleAddComment(task._id);
                                  }
                                }}
                                placeholder="Write a comment..."
                                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-blue-400/40 focus:bg-black/30"
                              />

                              <button
                                type="button"
                                onClick={() => handleAddComment(task._id)}
                                disabled={addingComment === task._id}
                                className="rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {addingComment === task._id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <MessageCircle className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="h-fit rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-300" />
                  <h2 className="text-xl font-bold">Project Members</h2>
                </div>

                <p className="mt-1 text-sm text-white/40">
                  {project.members.length} members
                </p>
              </div>
            </div>

            {isOwner && (
              <div className="mb-6 rounded-2xl border border-white/10 bg-black/20 p-4">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-white/40">
                  Add Member
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={memberUserId}
                    onChange={(event) => setMemberUserId(event.target.value)}
                    placeholder="Enter email or user ID"
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-purple-400/40"
                  />

                  <button
                    type="button"
                    onClick={handleAddMember}
                    disabled={addingMember}
                    className="rounded-xl bg-purple-500 px-4 text-white transition hover:bg-purple-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingMember ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-[11px] text-white/30">
                  Tip: paste the member's registered email address.
                </p>
              </div>
            )}

            {project.members.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">
                <Users className="mx-auto h-9 w-9 text-white/20" />
                <p className="mt-3 text-sm text-white/40">No members found.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {project.members.map((member) => {
                  const avatarSrc = resolveAvatarUrl(member.avatarUrl);

                  return (
                    <div
                      key={member._id}
                      className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 transition hover:border-white/20"
                    >
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-sm font-bold text-white">
                        {member.name.charAt(0).toUpperCase()}

                        {avatarSrc && (
                          <img
                            src={avatarSrc}
                            alt={member.name}
                            className="absolute inset-0 h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold">
                            {member.name}
                          </p>

                          {member._id === ownerId && (
                            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-medium text-emerald-300">
                              Owner
                            </span>
                          )}
                        </div>

                        <p className="truncate text-xs text-white/35">
                          {member.email}
                        </p>
                      </div>

                      {isOwner && member._id !== ownerId && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member._id)}
                          disabled={removingMemberId === member._id}
                          className="rounded-xl p-2 text-white/25 opacity-100 transition hover:bg-red-400/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100"
                          title="Remove member"
                        >
                          {removingMemberId === member._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserMinus className="h-4 w-4" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-[#0d1424] p-6 shadow-2xl shadow-black/50 sm:p-8">
            <div className="mb-7 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 text-xs font-bold tracking-[0.2em] text-blue-400">
                  EDIT PROJECT
                </div>

                <h2 className="text-2xl font-black">Update project details.</h2>

                <p className="mt-1 text-sm text-white/40">{project.name}</p>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                className="rounded-xl p-2 text-white/40 transition hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-white/70">
                  Project name
                </label>

                <input
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  placeholder="e.g. Marketing Website Redesign"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-blue-400/40 focus:bg-white/[0.07]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-white/70">
                  Description
                </label>

                <textarea
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  rows={4}
                  placeholder="What is this project about?"
                  className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-blue-400/40 focus:bg-white/[0.07]"
                />
              </div>
            </div>

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeEditModal}
                disabled={updatingProject}
                className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white/70 transition hover:bg-white/10 disabled:opacity-40"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleUpdateProject}
                disabled={updatingProject}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-black transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {updatingProject && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}

                {updatingProject ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
