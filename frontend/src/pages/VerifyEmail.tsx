import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "../services/api";
import { useAuth } from "../contexts";

type VerifyRes = {
  success: boolean;
  message: string;
  data: {
    user: any;
    isEmailVerified?: boolean;
  };
};

const RESEND_COOLDOWN = 60;

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user, updateUser } = useAuth();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);

  const from = (location.state as any)?.from?.pathname || "/dashboard";

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const cooldownLabel = `${Math.floor(cooldown / 60)}:${String(
    cooldown % 60,
  ).padStart(2, "0")}`;

  const onVerify = async () => {
    if (!token) {
      toast.error("Please login again");
      navigate("/login", { replace: true });
      return;
    }

    const clean = code.trim();
    if (!clean) {
      toast.error("Enter verification code");
      return;
    }

    try {
      setLoading(true);

      const res = await api<VerifyRes>("/auth/verify-email", {
        method: "POST",
        token,
        body: JSON.stringify({ code: clean }),
      });

      if (res.data?.user) updateUser(res.data.user);

      toast.success(res.message || "Email verified");
      navigate(from, { replace: true });
    } catch (e: any) {
      toast.error(e?.message || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (!token) return;
    if (cooldown > 0) return; // safety guard (button already disabled)

    try {
      setLoading(true);
      await api("/auth/resend-verification", { method: "POST", token });

      setCooldown(RESEND_COOLDOWN);

      toast.success("Verification code resent");
    } catch (e: any) {
      toast.error(e?.message || "Failed to resend");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <h1 className="text-2xl font-black">Verify your email</h1>
        <p className="mt-2 text-sm text-slate-400">
          We sent a verification code to{" "}
          <span className="text-slate-200 font-semibold">
            {user?.email || "your email"}
          </span>
        </p>

        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter code"
          disabled={loading}
          className="mt-5 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm outline-none disabled:opacity-60"
        />

        <button
          onClick={onVerify}
          disabled={loading}
          className="mt-4 w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-60"
        >
          {loading ? "Verifying..." : "Verify"}
        </button>

        <button
          onClick={onResend}
          disabled={loading || cooldown > 0}
          className="mt-3 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-white/[0.06] disabled:opacity-60"
        >
          {cooldown > 0 ? `Resend code in ${cooldownLabel}` : "Resend code"}
        </button>
      </div>
    </main>
  );
}
