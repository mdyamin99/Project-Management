import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Mail,
  PencilLine,
  Shield,
  UserRound,
  X,
  ArrowLeft,
  Camera,
} from "lucide-react";

import { api } from "../services/api";
import { useAuth } from "../contexts";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

type UserShape = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

type UpdateMeResponse = ApiResponse<{ user: UserShape } | UserShape>;
type UpdateAvatarResponse = ApiResponse<{ user: UserShape }>;

function pickUser(data: any): UserShape | null {
  if (!data) return null;
  return (data.user ?? data) as UserShape;
}

function ModalShell({
  title,
  subtitle,
  children,
  onClose,
  busy,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
      <button
        type="button"
        aria-label="Close modal"
        className="absolute inset-0"
        onClick={() => {
          if (!busy) onClose();
        }}
      />
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-slate-950/80 shadow-2xl shadow-black/60 backdrop-blur-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 p-6">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-black">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!busy) onClose();
            }}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-2 text-slate-300 transition hover:bg-white/[0.06]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, token, updateUser } = useAuth();

  const initials = useMemo(() => {
    const nm = user?.name?.trim();
    if (!nm) return "U";
    const parts = nm.split(" ").filter(Boolean);
    const a = parts[0]?.[0] ?? "U";
    const b = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return (a + b).toUpperCase();
  }, [user?.name]);

  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  const SERVER_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

  const avatarSrc = user?.avatarUrl
    ? user.avatarUrl.startsWith("http")
      ? user.avatarUrl
      : `${SERVER_ORIGIN}${user.avatarUrl}`
    : null;

  const fileRef = useRef<HTMLInputElement | null>(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [fullName, setFullName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);

  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setFullName(user?.name ?? "");
  }, [user?.name]);

  const openDetails = () => {
    setFullName(user?.name ?? "");
    setDetailsOpen(true);
  };

  const closeDetails = () => {
    if (saving) return;
    setDetailsOpen(false);
  };

  const onSave = async () => {
    if (!token) return;

    const nameTrim = fullName.trim();
    if (nameTrim.length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }

    try {
      setSaving(true);

      const res = await api<UpdateMeResponse>("/auth/me", {
        method: "PATCH",
        token,
        body: JSON.stringify({ name: nameTrim }),
      });

      const nextUser = pickUser(res.data);
      if (nextUser) updateUser(nextUser);

      toast.success(res.message || "Profile updated");
      setDetailsOpen(false);
    } catch (e: any) {
      toast.error(e?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const onPickAvatar = () => fileRef.current?.click();

  const onAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // reset input
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Max file size is 2MB.");
      return;
    }

    if (!token) return;

    try {
      setUploading(true);

      const form = new FormData();
      form.append("avatar", file);

      const res = await api<UpdateAvatarResponse>("/auth/me/avatar", {
        method: "PATCH",
        token,
        body: form,
      });

      const nextUser = res.data?.user;
      if (nextUser) updateUser(nextUser);

      toast.success(res.message || "Profile picture updated");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={onAvatarSelected}
      />

      <div className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between gap-4">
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
          <div />
        </div>

        <header className="mb-8">
          <p className="mb-3 text-xs font-bold tracking-[0.22em] text-cyan-400">
            ACCOUNT
          </p>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
            Profile
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
            Update your profile picture and display name.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="h-14 w-14 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cyan-400 to-violet-500 text-lg font-black text-slate-950">
                      {initials}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onPickAvatar}
                  disabled={uploading}
                  className="absolute -bottom-2 -right-2 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-slate-950/80 text-slate-200 shadow-lg shadow-black/40 transition hover:bg-slate-950 disabled:opacity-60"
                  title="Change photo"
                  aria-label="Change photo"
                >
                  {uploading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <Camera size={16} />
                  )}
                </button>
              </div>

              <div className="min-w-0">
                <p className="truncate text-lg font-bold">
                  {user?.name || "User"}
                </p>
                <p className="truncate text-sm text-slate-500">
                  {user?.email || "user@example.com"}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center gap-3">
                  <UserRound size={18} className="text-cyan-300" />
                  <div>
                    <p className="text-sm font-semibold">Personal details</p>
                    <p className="text-xs text-slate-500">
                      Display name & photo
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center gap-3">
                  <Shield size={18} className="text-violet-300" />
                  <div>
                    <p className="text-sm font-semibold">Security</p>
                    <p className="text-xs text-slate-500">
                      Social login enabled
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center gap-3">
                  <Mail size={18} className="text-slate-300" />
                  <div>
                    <p className="text-sm font-semibold">Email</p>
                    <p className="text-xs text-slate-500">Read-only</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-6 lg:col-span-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Personal details
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Update your display name.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openDetails}
                  className="inline-flex w-fit items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.06]"
                >
                  <PencilLine size={18} />
                  Edit
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {detailsOpen && (
        <ModalShell
          title="Edit personal details"
          subtitle="Update your display name."
          onClose={closeDetails}
          busy={saving}
        >
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Full name
              </label>
              <div className="relative">
                <UserRound
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40 focus:bg-white/[0.07]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Email (read-only)
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={user?.email ?? ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-2xl border border-white/10 bg-slate-900/40 py-3 pl-11 pr-4 text-sm text-slate-400 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDetails}
                disabled={saving}
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.06] disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </ModalShell>
      )}
    </main>
  );
}
