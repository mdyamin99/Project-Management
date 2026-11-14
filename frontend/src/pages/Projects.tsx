import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { api } from "../services/api";
import { useAuth } from "../contexts";

type Project = {
  _id: string;
  name: string;
  description: string;
  owner:
    | string
    | {
        _id: string;
        name: string;
        email: string;
      };
  members: Array<{
    _id: string;
    name: string;
    email: string;
  }>;
  createdAt: string;
  updatedAt: string;
};

type ProjectsResponse = {
  success: boolean;
  message: string;
  data: Project[];
};

type ProjectResponse = {
  success: boolean;
  message: string;
  data: Project;
};

type CreateProject = {
  name: string;
  description: string;
};

export default function Projects() {
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<CreateProject>({
    name: "",
    description: "",
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [buttonDisabled, setButtonDisabled] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const getProjects = async () => {
    if (!token) return;

    try {
      setLoading(true);

      const response = await api<ProjectsResponse>("/projects", {
        method: "GET",
        token,
      });

      setProjects(response.data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load projects.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProjects();
  }, [token]);

  useEffect(() => {
    if (
      project.name.trim().length >= 2 &&
      project.name.trim().length <= 100 &&
      project.description.trim().length <= 1000
    ) {
      setButtonDisabled(false);
    } else {
      setButtonDisabled(true);
    }
  }, [project]);

  const onCreateProject = async () => {
    if (buttonDisabled || creating || !token) return;

    try {
      setCreating(true);

      const response = await api<ProjectResponse>("/projects", {
        method: "POST",
        token,
        body: JSON.stringify({
          name: project.name.trim(),
          description: project.description.trim(),
        }),
      });

      setProjects((prev) => [response.data, ...prev]);

      setProject({
        name: "",
        description: "",
      });

      setShowModal(false);

      toast.success(response.message || "Project created successfully");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create project.";

      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  const onDeleteProject = async (projectId: string) => {
    if (!token || deletingId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this project?",
    );

    if (!confirmed) return;

    try {
      setDeletingId(projectId);

      const response = await api<{ message: string }>(
        `/projects/${projectId}`,
        {
          method: "DELETE",
          token,
        },
      );

      setProjects((prev) => prev.filter((item) => item._id !== projectId));

      toast.success(response.message || "Project deleted successfully");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete project.";

      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProjects = projects.filter((item) => {
    const value = search.toLowerCase();

    return (
      item.name.toLowerCase().includes(value) ||
      item.description.toLowerCase().includes(value)
    );
  });

  const isOwner = (item: Project) => {
    const ownerId =
      typeof item.owner === "string" ? item.owner : item.owner._id;

    return ownerId === user?.id;
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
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

        <section className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-cyan-400">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              WORKSPACE
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
              Projects
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
              Create and manage your project workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="group flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-bold shadow-lg shadow-cyan-500/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-500/20"
          >
            <Plus
              size={18}
              className="transition-transform group-hover:rotate-90"
            />
            New Project
          </button>
        </section>

        <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-semibold">All Projects</p>

            <p className="mt-1 text-xs text-slate-600">
              {projects.length} {projects.length === 1 ? "project" : "projects"}{" "}
              in your workspace
            </p>
          </div>

          <div className="group relative w-full sm:w-80">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 transition-colors group-focus-within:text-cyan-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white outline-none transition-all placeholder:text-slate-600 hover:border-white/20 focus:border-cyan-400/40 focus:bg-white/[0.06] focus:ring-4 focus:ring-cyan-400/5"
            />
          </div>
        </section>

        {loading ? (
          <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-white/10 bg-white/[0.03]">
            <div className="flex flex-col items-center gap-4">
              <Loader2 size={34} className="animate-spin text-cyan-400" />

              <p className="text-sm text-slate-500">Loading projects...</p>
            </div>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/[0.025] px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-400/10 text-cyan-400">
              <FolderKanban size={28} />
            </div>

            <h2 className="mt-5 text-xl font-bold">
              {search ? "No projects found" : "No projects yet"}
            </h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              {search
                ? "Try another search term."
                : "Create your first project and start organizing your work."}
            </p>

            {!search && (
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="mt-6 flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition-all hover:-translate-y-0.5"
              >
                <Plus size={17} />
                Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((item) => (
              <article
                key={item._id}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.055]"
              >
                <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-cyan-400/5 blur-2xl transition-all group-hover:bg-cyan-400/10" />

                <div className="relative">
                  <div className="flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/15 to-blue-500/10 text-cyan-400">
                      <FolderKanban size={22} />
                    </div>

                    {isOwner(item) && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(item._id)}
                        disabled={deletingId === item._id}
                        className="rounded-xl p-2 text-slate-600 transition-all hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === item._id ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Trash2 size={17} />
                        )}
                      </button>
                    )}
                  </div>

                  <h2 className="mt-6 truncate text-xl font-bold">
                    {item.name}
                  </h2>

                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                    {item.description || "No description provided."}
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {item.members.slice(0, 3).map((member) => (
                          <div
                            key={member._id}
                            title={member.name}
                            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-950 bg-gradient-to-br from-cyan-400 to-violet-500 text-[10px] font-bold"
                          >
                            {member.name?.charAt(0).toUpperCase()}
                          </div>
                        ))}

                        {item.members.length > 3 && (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-950 bg-white/10 text-[10px] font-bold text-slate-400">
                            +{item.members.length - 3}
                          </div>
                        )}
                      </div>

                      <span className="text-xs text-slate-600">
                        {item.members.length} members
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${item._id}`)}
                      className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-slate-400 transition-all hover:border-cyan-400/20 hover:bg-cyan-400/5 hover:text-cyan-400"
                    >
                      Open
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-md">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl shadow-black/50">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                  New workspace
                </p>

                <h2 className="mt-1 text-xl font-bold">Create Project</h2>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl p-2 text-slate-500 transition-all hover:bg-white/5 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Project name
                </label>

                <input
                  id="project-name"
                  type="text"
                  value={project.name}
                  onChange={(e) =>
                    setProject({
                      ...project,
                      name: e.target.value,
                    })
                  }
                  placeholder="e.g. Website Redesign"
                  maxLength={100}
                  disabled={creating}
                  className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-sm text-white outline-none transition-all placeholder:text-slate-600 hover:border-white/20 focus:border-cyan-400/50 focus:ring-4 focus:ring-cyan-400/10 disabled:opacity-50"
                />

                <p className="mt-2 text-right text-[11px] text-slate-600">
                  {project.name.length}/100
                </p>
              </div>

              <div>
                <label
                  htmlFor="project-description"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Description
                </label>

                <textarea
                  id="project-description"
                  value={project.description}
                  onChange={(e) =>
                    setProject({
                      ...project,
                      description: e.target.value,
                    })
                  }
                  placeholder="What is this project about?"
                  rows={5}
                  maxLength={1000}
                  disabled={creating}
                  className="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-sm text-white outline-none transition-all placeholder:text-slate-600 hover:border-white/20 focus:border-cyan-400/50 focus:ring-4 focus:ring-cyan-400/10 disabled:opacity-50"
                />

                <p className="mt-2 text-right text-[11px] text-slate-600">
                  {project.description.length}/1000
                </p>
              </div>

              <button
                type="button"
                onClick={onCreateProject}
                disabled={buttonDisabled || creating}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3.5 text-sm font-bold shadow-lg shadow-cyan-500/10 transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
              >
                {creating ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Create Project
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
