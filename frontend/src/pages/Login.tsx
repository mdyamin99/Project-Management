import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import toast from "react-hot-toast";
import logo from "../assets/projectflow-logo.jfif";

import { useAuth } from "../contexts";

type LoginUser = {
  email: string;
  password: string;
};

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.6 32.4 29.2 35 24 35c-6.1 0-11-4.9-11-11s4.9-11 11-11c2.7 0 5.2 1 7.1 2.8l5.7-5.7C33.4 7 28.9 5 24 5 12.4 5 3 14.4 3 26s9.4 21 21 21 21-9.4 21-21c0-1.3-.1-2.2-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c2.7 0 5.2 1 7.1 2.8l5.7-5.7C33.4 7 28.9 5 24 5c-7.8 0-14.6 4.2-17.7 9.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 47c4.8 0 9.2-1.8 12.5-4.8l-5.8-4.8c-1.8 1.3-4.1 2-6.7 2-5.2 0-9.6-3.3-11.2-7.9l-6.6 5.1C9.4 42.7 16.2 47 24 47z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-1 2.8-3 5-5.6 6.4l.1.1 5.8 4.8C38.7 36.3 45 32 45 26c0-1.3-.1-2.2-.4-3.5z"
      />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 .5C5.73.5.75 5.6.75 12c0 5.12 3.2 9.46 7.64 11
        .56.1.77-.25.77-.55v-2.1c-3.11.7-3.77-1.54-3.77-1.54
        -.51-1.32-1.25-1.67-1.25-1.67-1.02-.72.08-.71.08-.71
        1.13.08 1.72 1.2 1.72 1.2 1.01 1.77 2.65 1.26 3.3.96
        .4.36.76-1.07.76-1.08.89-.25 1.84-.38 2.79-.38.95 0 1.9.13
        2.79.38 2.14-1.48 3.08-1.18 3.08-1.18.61 1.59.23 2.76.11
        3.05.71.8 1.14 1.82 1.14 3.07 0 4.41-2.61 5.38-5.1 5.66
        .4.36.76 1.07.76 2.16v3.2c0 .3.2.66.78.55A11.52 11.52 0 0 0 23.25 12
        C23.25 5.6 18.27.5 12 .5Z"
      />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.05-1.86-3.05
        -1.86 0-2.14 1.45-2.14 2.95v5.67H9.33V9h3.41v1.56h.05
        c.47-.9 1.63-1.86 3.36-1.86 3.59 0 4.25 2.36 4.25 5.43v6.32ZM5.34 7.43
        a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.12 20.45H3.56V9h3.56v11.45Z"
      />
    </svg>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, user } = useAuth();

  const addingAccount = searchParams.get("add") === "1";

  const [form, setForm] = useState<LoginUser>({
    email: "",
    password: "",
  });

  const [buttonDisabled, setButtonDisabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const loginWith = (provider: "google" | "github" | "linkedin") => {
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  const onLogin = async () => {
    if (buttonDisabled || loading) return;

    try {
      setLoading(true);

      const response = await login(form);

      toast.success(response.message || "Login successful");

      const isVerified = response.data.user?.isEmailVerified !== false;
      navigate(isVerified ? "/dashboard" : "/verify-email");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (form.email.trim().length > 0 && form.password.trim().length > 0) {
      setButtonDisabled(false);
    } else {
      setButtonDisabled(true);
    }
  }, [form]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] shadow-2xl shadow-black/40 backdrop-blur-2xl lg:grid-cols-2">
          <section className="hidden flex-col justify-between border-r border-white/10 p-10 lg:flex xl:p-14">
            <div>
              <div className="mb-8 flex items-center gap-3">
                <img
                  src={logo}
                  alt="ProjectFlow logo"
                  className="h-10 w-10 rounded-xl object-cover ring-1 ring-white/10 transition group-hover:ring-cyan-400/50"
                />

                <span className="text-xl font-bold tracking-tight">
                  Project
                  <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                    Flow
                  </span>
                </span>
              </div>

              <div className="max-w-md">
                <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-cyan-400">
                  Project Management
                </p>

                <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
                  Build.
                  <br />
                  Manage.
                  <br />
                  <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                    Deliver.
                  </span>
                </h1>

                <p className="mt-6 max-w-sm text-sm leading-7 text-slate-400">
                  Manage projects, organize tasks, collaborate with your team,
                  and keep everything moving from one powerful workspace.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                ["01", "Organize"],
                ["02", "Collaborate"],
                ["03", "Deliver"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <p className="text-xl font-bold">{number}</p>
                  <p className="mt-1 text-xs text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="flex items-center justify-center p-6 sm:p-10 xl:p-14">
            <div className="w-full max-w-md">
              <div className="mb-10 flex items-center gap-3 lg:hidden">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600">
                  <span className="text-lg font-black">P</span>
                </div>

                <span className="text-xl font-bold">ProjectFlow</span>
              </div>

              <div className="mb-8">
                <p className="mb-2 text-sm font-medium text-cyan-400">
                  {addingAccount ? "Add another account" : "Welcome back"}
                </p>

                <h2 className="text-3xl font-bold tracking-tight">
                  {loading
                    ? "Signing you in..."
                    : addingAccount
                      ? "Add account"
                      : "Sign in"}
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {addingAccount
                    ? "Sign in with another account. It will be saved so you can switch anytime."
                    : "Enter your credentials to continue to your workspace."}
                </p>
              </div>

              {addingAccount && (
                <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                  <p className="min-w-0 truncate text-xs text-slate-400">
                    Currently signed in as{" "}
                    <span className="font-semibold text-white">
                      {user?.email || "—"}
                    </span>
                  </p>

                  <Link
                    to="/dashboard"
                    className="shrink-0 text-xs font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
                  >
                    Cancel
                  </Link>
                </div>
              )}

              <div className="mb-6">
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => loginWith("google")}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] transition hover:bg-white/[0.06] disabled:opacity-50"
                    title="Continue with Google"
                    aria-label="Continue with Google"
                  >
                    <GoogleIcon className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => loginWith("github")}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] transition hover:bg-white/[0.06] disabled:opacity-50"
                    title="Continue with GitHub"
                    aria-label="Continue with GitHub"
                  >
                    <GitHubIcon className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => loginWith("linkedin")}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] transition hover:bg-white/[0.06] disabled:opacity-50"
                    title="Continue with LinkedIn"
                    aria-label="Continue with LinkedIn"
                  >
                    <LinkedInIcon className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-xs font-semibold text-slate-600">
                    or use email & password
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
              </div>

              <form
                className="space-y-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  onLogin();
                }}
              >
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Email address
                  </label>

                  <div className="group relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400"
                    />

                    <input
                      id="email"
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          email: e.target.value,
                        })
                      }
                      placeholder="you@example.com"
                      autoComplete="email"
                      disabled={loading}
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-cyan-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-slate-300"
                    >
                      Password
                    </label>

                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-cyan-400 transition-colors hover:text-cyan-300"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="group relative">
                    <LockKeyhole
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400"
                    />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          password: e.target.value,
                        })
                      }
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      disabled={loading}
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3.5 pl-12 pr-12 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-cyan-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-500 transition-all hover:bg-white/10 hover:text-white"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={buttonDisabled || loading}
                  className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {addingAccount ? "Add account" : "Sign in"}
                      <ArrowRight
                        size={17}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-8 text-center text-sm text-slate-500">
                Don&apos;t have an account?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
                >
                  Create account
                </Link>
              </p>

              <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-slate-600">
                <span className="h-1 w-1 rounded-full bg-cyan-400" />
                Secure authentication
                <span className="h-1 w-1 rounded-full bg-violet-400" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
