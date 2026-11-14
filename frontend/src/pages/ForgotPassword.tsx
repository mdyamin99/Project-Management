import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  LockKeyhole,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";

import { api } from "../services/api";

type ResetRes = { success: boolean; message: string; data: null };

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const cleanEmail = email.trim().toLowerCase();

  const requestCode = async (stay: boolean) => {
    if (loading) return;

    if (!cleanEmail) {
      toast.error("Enter your email address");
      return;
    }

    try {
      setLoading(true);

      const res = await api<ResetRes>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: cleanEmail }),
      });

      toast.success(res.message || "Reset code sent");
      if (!stay) setStep("code");
    } catch (e: any) {
      toast.error(e?.message || "Failed to send code");
    } finally {
      setLoading(false);
    }
  };

  const doReset = async () => {
    if (loading) return;

    if (!code.trim()) {
      toast.error("Enter the 6-digit code");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      await api<ResetRes>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: cleanEmail,
          code: code.trim(),
          password,
        }),
      });

      toast.success("Password updated — sign in with your new password");
      navigate("/login", { replace: true });
    } catch (e: any) {
      toast.error(e?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-cyan-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-50";

  const btnCls =
    "group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0";

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-10">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 shadow-lg shadow-cyan-500/20">
              <span className="text-lg font-black">P</span>
            </div>
            <span className="text-xl font-bold tracking-tight">
              ProjectFlow
            </span>
          </div>

          <p className="mb-2 text-sm font-medium text-cyan-400">
            {step === "email" ? "Account recovery" : "Check your email"}
          </p>

          <h2 className="text-3xl font-bold tracking-tight">
            {loading
              ? "Please wait..."
              : step === "email"
                ? "Forgot password?"
                : "Enter reset code"}
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {step === "email"
              ? "Enter the email you signed up with and we'll send you a 6-digit code."
              : `We sent a 6-digit code to ${email}. It expires in 10 minutes.`}
          </p>

          {step === "email" ? (
            <div className="mt-8 space-y-5">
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={loading}
                    className={inputCls}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => requestCode(false)}
                disabled={loading}
                className={btnCls}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send code
                    <ArrowRight
                      size={17}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="code"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  6-digit code
                </label>

                <div className="group relative">
                  <KeyRound
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400"
                  />

                  <input
                    id="code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="123456"
                    autoComplete="one-time-code"
                    disabled={loading}
                    className={`${inputCls} pl-12 tracking-[0.4em]`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  New password
                </label>

                <div className="group relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400"
                  />

                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    disabled={loading}
                    className={`${inputCls} pr-12`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-500 transition-all hover:bg-white/10 hover:text-white"
                  >
                    {showPassword ? (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Confirm new password
                </label>

                <div className="group relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-cyan-400"
                  />

                  <input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repeat new password"
                    autoComplete="new-password"
                    disabled={loading}
                    className={inputCls}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={doReset}
                disabled={loading}
                className={btnCls}
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Updating...
                  </>
                ) : (
                  <>
                    Reset password
                    <ArrowRight
                      size={17}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => setStep("email")}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-slate-200 disabled:opacity-50"
                >
                  <ArrowLeft size={15} />
                  Change email
                </button>

                <button
                  type="button"
                  onClick={() => requestCode(true)}
                  disabled={loading}
                  className="font-medium text-cyan-400 transition-colors hover:text-cyan-300 disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </div>
          )}

          <p className="mt-8 text-center text-sm text-slate-500">
            Remember it?{" "}
            <Link
              to="/login"
              className="font-semibold text-cyan-400 transition-colors hover:text-cyan-300"
            >
              Sign in
            </Link>
          </p>

          <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-slate-600">
            <span className="h-1 w-1 rounded-full bg-cyan-400" />
            Secure password reset
            <span className="h-1 w-1 rounded-full bg-violet-400" />
          </div>
        </div>
      </div>
    </main>
  );
}
