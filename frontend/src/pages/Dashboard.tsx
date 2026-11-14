import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../contexts";
import { api } from "../services/api";
import NotificationBell from "../components/NotificationBell";
import projectFlowLogo from "../assets/projectflow-logo.jfif";

type Stat = {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  href: string;
};

type Activity = {
  title: string;
  description: string;
  time: string;
};

type SummaryRes = {
  success: boolean;
  message: string;
  data: {
    stats: {
      projects: number;
      tasks: number;
      completed: number;
      teamMembers: number;
    };
    progress: { percent: number; completed: number; total: number };
    activities: { title: string; description: string; at: string }[];
  };
};

const SERVER_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function resolveAvatarUrl(url?: string | null) {
  if (!url) return "";

  return url.startsWith("http") ? url : `${SERVER_ORIGIN}${url}`;
}

function getInitial(name?: string) {
  return name?.trim()?.charAt(0)?.toUpperCase() || "U";
}

function formatRelative(iso: string) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(then).toLocaleDateString();
}

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, logout, accounts, switchAccount } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [summary, setSummary] = useState<SummaryRes["data"] | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadSummary = async () => {
      try {
        setSummaryLoading(true);

        const res = await api<SummaryRes>("/dashboard/summary", {
          token: token ?? undefined,
        });

        if (!cancelled) {
          setSummary(res.data);
          setSummaryError("");
        }
      } catch (e: any) {
        if (!cancelled) {
          setSummaryError(e?.message || "Could not load workspace data");
        }
      } finally {
        if (!cancelled) setSummaryLoading(false);
      }
    };

    loadSummary();

    return () => {
      cancelled = true; // page ছাড়লে setState বন্ধ
    };
  }, [token]);

  useEffect(() => {
    if (!accountMenuOpen) return;

    const onDocClick = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", onDocClick);

    return () => document.removeEventListener("mousedown", onDocClick);
  }, [accountMenuOpen]);

  const stats: Stat[] = [
    {
      title: "Projects",
      value: summary?.stats.projects ?? 0,
      description: "Active projects",
      icon: FolderKanban,
      href: "/projects",
    },
    {
      title: "Tasks",
      value: summary?.stats.tasks ?? 0,
      description: "Total tasks",
      icon: ClipboardList,
      href: "/tasks",
    },
    {
      title: "Completed",
      value: summary?.stats.completed ?? 0,
      description: "Tasks completed",
      icon: CheckCircle2,
      href: "/tasks",
    },
    {
      title: "Team Members",
      value: summary?.stats.teamMembers ?? 0,
      description: "People collaborating",
      icon: Users,
      href: "/projects",
    },
  ];

  const activities: Activity[] = (summary?.activities ?? []).map((a) => ({
    title: a.title,
    description: a.description,
    time: formatRelative(a.at),
  }));

  const progressPercent = summary?.progress.percent ?? 0;

  const navigation = [
    { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
    { label: "Projects", icon: FolderKanban, href: "/projects" },
    { label: "Tasks", icon: ClipboardList, href: "/tasks" },
  ];

  const avatarSrc = resolveAvatarUrl(user?.avatarUrl);
  const initial = getInitial(user?.name);

      const onLogout = () => {
        logout();
        setLogoutConfirmOpen(false);
        setAccountMenuOpen(false);
        toast.success("Logged out successfully");

        window.location.assign("/");
      };

  const onAddAccount = () => {
    setAccountMenuOpen(false);
    navigate("/login?add=1");
  };

  const onSwitch = (accountId: string) => {
    if (accountId === user?.id) {
      setAccountMenuOpen(false);
      return;
    }

    switchAccount(accountId);
    setAccountMenuOpen(false);
    toast.success("Switched account");
    navigate("/dashboard");
  };

  const filteredStats = stats.filter((stat) =>
    stat.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />
      </div>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="dashboard-sidebar"
        className={[
          "fixed left-0 top-0 z-50 flex h-screen w-72 flex-col",
          "border-r border-white/10",
          "bg-gradient-to-b from-slate-950/98 via-slate-950/95 to-slate-950/90",
          "backdrop-blur-2xl",
          "shadow-2xl shadow-black/60",
          "ring-1 ring-white/10",
          "transition-transform duration-300 ease-out",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <Link
            to="/dashboard"
            className="flex items-center gap-3.5"
            onClick={() => setSidebarOpen(false)}
          >
            <div className="h-12 w-12 overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-lg shadow-black/30">
              <img
                src={projectFlowLogo}
                alt="ProjectFlow logo"
                className="h-full w-full object-cover"
                draggable={false}
              />
            </div>

            <div className="leading-tight">
              <p className="text-[16px] font-extrabold tracking-tight">
                ProjectFlow
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.22em] text-slate-500">
                Workspace
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
            Main menu
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.href;

              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-300 ${
                    active
                      ? "bg-gradient-to-r from-cyan-500/15 to-blue-500/10 text-cyan-300 shadow-lg shadow-cyan-500/5"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <Icon
                    size={19}
                    className={
                      active
                        ? "text-cyan-400"
                        : "text-slate-500 transition-colors group-hover:text-slate-300"
                    }
                  />
                  <span>{item.label}</span>

                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
                  )}
                </Link>
              );
            })}
          </nav>

          <p className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
            Account
          </p>

          <nav className="space-y-1">
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className="group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-400 transition-all hover:bg-white/[0.04] hover:text-white"
            >
              <Users
                size={19}
                className="text-slate-500 group-hover:text-slate-300"
              />
              Profile
            </Link>

            <Link
              to="/settings"
              onClick={() => setSidebarOpen(false)}
              className="group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-400 transition-all hover:bg-white/[0.04] hover:text-white"
            >
              <Settings
                size={19}
                className="text-slate-500 group-hover:text-slate-300"
              />
              Settings
            </Link>
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div ref={accountMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              aria-expanded={accountMenuOpen}
              className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name || "User"}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                  draggable={false}
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 font-bold">
                  {initial}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {user?.name || "User"}
                </p>

                <p className="truncate text-xs text-slate-500">
                  {user?.email || "user@example.com"}
                </p>
              </div>

              <ChevronDown
                size={16}
                className={`shrink-0 text-slate-500 transition-transform ${
                  accountMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {accountMenuOpen && (
              <div className="absolute bottom-full left-0 z-[60] mb-2 w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl">
                <p className="border-b border-white/10 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  Accounts
                </p>

                <div className="max-h-56 overflow-y-auto p-2">
                  {accounts.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-slate-600">
                      No saved accounts
                    </p>
                  ) : (
                    accounts.map((account) => {
                      const isActive = account.user.id === user?.id;
                      const src = resolveAvatarUrl(account.user.avatarUrl);

                      return (
                        <button
                          key={account.user.id}
                          type="button"
                          onClick={() => onSwitch(account.user.id)}
                          className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-white/[0.06] ${
                            isActive ? "bg-white/[0.05]" : ""
                          }`}
                        >
                          {src ? (
                            <img
                              src={src}
                              alt={account.user.name}
                              className="h-9 w-9 shrink-0 rounded-lg object-cover"
                              draggable={false}
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 text-sm font-bold">
                              {getInitial(account.user.name)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                              {account.user.name}
                            </p>

                            <p className="truncate text-xs text-slate-500">
                              {account.user.email}
                            </p>
                          </div>

                          {isActive && (
                            <Check
                              size={16}
                              className="shrink-0 text-cyan-400"
                            />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-white/10 p-2">
                  <button
                    type="button"
                    onClick={onAddAccount}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <UserPlus size={17} className="text-slate-500" />
                    Add account
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-red-500/10 hover:text-red-300"
                  >
                    <LogOut size={17} className="text-slate-500" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      <section
        className={[
          "relative min-h-screen",
          "transition-[padding-left] duration-300 ease-out",
          sidebarOpen ? "lg:pl-72" : "lg:pl-0",
        ].join(" ")}
      >
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-slate-950/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={sidebarOpen ? "Close menu" : "Open menu"}
              aria-expanded={sidebarOpen}
              aria-controls="dashboard-sidebar"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-slate-400 transition-all hover:bg-white/[0.06] hover:text-white"
            >
              <Menu size={20} />
            </button>

            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 sm:flex">
              <Search size={16} className="text-slate-500" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search workspace..."
                className="w-44 bg-transparent text-sm text-white outline-none placeholder:text-slate-600"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />

            <div className="ml-2 hidden h-8 w-px bg-white/10 sm:block" />

            <Link
              to="/profile"
              title="Profile"
              className="ml-2 flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 text-sm font-bold transition hover:ring-2 hover:ring-cyan-400/40"
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name || "User"}
                  className="h-full w-full object-cover"
                  draggable={false}
                />
              ) : (
                initial
              )}
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-sm font-semibold text-cyan-400">
                Overview
              </p>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Good to see you,{" "}
                <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  {user?.name?.split(" ")[0] || "there"}
                </span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
                Here's what's happening across your workspace today.
              </p>
            </div>

            <Link
              to="/projects"
              className="group flex w-fit items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-bold shadow-lg shadow-cyan-500/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-500/20"
            >
              <Plus size={17} />
              New Project
              <ChevronRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>

          {summaryError && !summaryLoading && (
            <p className="mb-6 rounded-2xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
              {summaryError} — check that your backend is running on port 5000.
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filteredStats.map((stat) => {
              const Icon = stat.icon;

              return (
                <Link
                  key={stat.title}
                  to={stat.href}
                  className="group rounded-3xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/20 hover:bg-white/[0.055]"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-400 transition-transform duration-300 group-hover:scale-110">
                      <Icon size={21} />
                    </div>

                    <ChevronRight
                      size={17}
                      className="text-slate-700 transition-all group-hover:translate-x-1 group-hover:text-slate-400"
                    />
                  </div>

                  <p className="mt-6 text-3xl font-bold">
                    {summaryLoading ? "—" : stat.value}
                  </p>

                  <p className="mt-1 text-sm font-medium text-slate-300">
                    {stat.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    {stat.description}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 xl:col-span-2">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Task Progress
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Overall completion across your workspace
                  </p>
                </div>

                <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-400">
                  {summaryLoading ? "—" : `${progressPercent}%`}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 shadow-lg shadow-blue-500/20 transition-all duration-700"
                  style={{
                    width: `${summaryLoading ? 0 : progressPercent}%`,
                  }}
                />
              </div>

              <div className="mt-5 flex justify-between text-xs text-slate-500">
                <span>{summary?.progress.completed ?? 0} completed</span>
                <span>{summary?.progress.total ?? 0} total tasks</span>
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-6">
              <p className="text-sm font-semibold text-white">Quick Actions</p>

              <div className="mt-5 space-y-3">
                <Link
                  to="/projects"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition-all hover:border-cyan-400/20 hover:bg-cyan-400/5"
                >
                  <div className="flex items-center gap-3">
                    <FolderKanban size={18} className="text-cyan-400" />
                    <span className="text-sm font-medium">Manage Projects</span>
                  </div>

                  <ChevronRight size={16} className="text-slate-600" />
                </Link>

                <Link
                  to="/tasks"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition-all hover:border-violet-400/20 hover:bg-violet-400/5"
                >
                  <div className="flex items-center gap-3">
                    <ClipboardList size={18} className="text-violet-400" />
                    <span className="text-sm font-medium">View Tasks</span>
                  </div>

                  <ChevronRight size={16} className="text-slate-600" />
                </Link>
              </div>
            </section>
          </div>

          <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.035] p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">
                  Recent Activity
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Latest updates from your workspace
                </p>
              </div>

              <button
                type="button"
                className="text-xs font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
              >
                View all
              </button>
            </div>

            <div className="space-y-2">
              {summaryLoading && (
                <>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="flex animate-pulse items-center gap-4 rounded-2xl p-4"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-xl bg-white/[0.05]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/3 rounded bg-white/[0.06]" />
                        <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
                      </div>
                    </div>
                  ))}
                </>
              )}

              {!summaryLoading && activities.length === 0 && !summaryError && (
                <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center">
                  <p className="text-sm font-medium text-slate-300">
                    No activity yet
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Create a project or add a task and it will show up here.
                  </p>
                </div>
              )}

              {!summaryLoading &&
                activities.map((activity, index) => (
                  <div
                    key={`${activity.title}-${index}`}
                    className="flex items-center gap-4 rounded-2xl border border-transparent p-4 transition-all hover:border-white/10 hover:bg-white/[0.025]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.05]">
                      <div className="h-2 w-2 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-200">
                        {activity.title}
                      </p>

                      <p className="mt-1 truncate text-xs text-slate-600">
                        {activity.description}
                      </p>
                    </div>

                    <span className="text-[11px] text-slate-600">
                      {activity.time}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        </div>
      </section>

      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl shadow-black/60">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
              <LogOut size={22} />
            </div>

            <h3 className="text-xl font-black">Log out?</h3>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              You're about to log out of{" "}
              <span className="font-semibold text-white">{user?.email}</span>.
              You can always sign back in.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="flex-1 rounded-2xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-400"
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
