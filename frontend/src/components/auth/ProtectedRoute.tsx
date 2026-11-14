import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts";

const LOGOUT_FLAG_KEY = "pf_logged_out";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-cyan-400" />
          <p className="text-sm text-slate-400">Restoring your session...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    const justLoggedOut =
      window.sessionStorage.getItem(LOGOUT_FLAG_KEY) === "1";

    if (justLoggedOut) {
      window.sessionStorage.removeItem(LOGOUT_FLAG_KEY);
      return <Navigate to="/" replace />;
    }

    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user.isEmailVerified === false && location.pathname !== "/verify-email") {
    return <Navigate to="/verify-email" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
