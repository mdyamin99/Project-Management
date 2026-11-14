import { ArrowLeft, Compass, Home, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[35rem] w-[35rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="absolute -left-32 top-0 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-3xl text-center">
        <div className="glass animate-fade-in rounded-[2rem] border border-white/10 p-8 shadow-2xl shadow-black/30 sm:p-12">
          <div className="mx-auto mb-7 flex h-20 w-20 animate-float items-center justify-center rounded-3xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
            <Compass size={38} />
          </div>

          <div className="text-[7rem] font-black leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-violet-400 sm:text-[9rem]">
            404
          </div>

          <div className="mt-5">
            <p className="mb-2 text-xs font-bold tracking-[0.25em] text-cyan-400">
              PAGE NOT FOUND
            </p>

            <h1 className="text-2xl font-black sm:text-4xl">
              Looks like you took a wrong turn.
            </h1>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-400 sm:text-base">
              The page you're looking for doesn't exist, was moved, or is no
              longer available.
            </p>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:-translate-y-0.5 hover:shadow-cyan-500/30"
            >
              <Home size={17} />
              Back to Dashboard
            </Link>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={17} />
              Go Back
            </button>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-600">
            <Search size={13} />
            <span>ProjectFlow workspace</span>
          </div>
        </div>
      </div>
    </main>
  );
}
