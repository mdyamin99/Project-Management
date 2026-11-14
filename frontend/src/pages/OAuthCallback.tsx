import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { api } from "../services/api";

type MeResponse = {
  success: boolean;
  message: string;
  data: any;
};

export default function OAuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(window.location.hash.replace("#", ""));
      const accessToken = params.get("accessToken");

      if (!accessToken) {
        toast.error("OAuth failed. Please try again.");
        navigate("/login", { replace: true });
        return;
      }

      try {
        localStorage.setItem("accessToken", accessToken);

        const me = await api<MeResponse>("/auth/me", {
          method: "GET",
          token: accessToken,
        });

        const nextUser = me.data?.user ?? me.data;
        localStorage.setItem("user", JSON.stringify(nextUser));

        window.location.replace("/dashboard");
      } catch (e: any) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");

        toast.error(e?.message || "OAuth login failed");
        navigate("/login", { replace: true });
      }
    };

    run();
  }, [navigate]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
      <p className="text-sm text-slate-400">Signing you in...</p>
    </main>
  );
}
