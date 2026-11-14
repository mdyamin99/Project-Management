import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Check,
  Lock,
  LogOut,
  Moon,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { useAuth } from "../contexts";
import { api } from "../services/api";

const SETTINGS_KEY = "pf_settings";

type AppSettings = {
  notifications: boolean;
  emailUpdates: boolean;
  darkMode: boolean;
  compactMode: boolean;
};

const DEFAULT_SETTINGS: AppSettings = {
  notifications: true,
  emailUpdates: true,
  darkMode: true,
  compactMode: false,
};

const loadSettings = (): AppSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);

    if (!raw) return DEFAULT_SETTINGS;

    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const saveSettings = (settings: AppSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

const applyThemeClasses = (settings: AppSettings) => {
  const root = document.documentElement;

  root.classList.toggle("theme-soft", !settings.darkMode);
  root.classList.toggle("compact-mode", settings.compactMode);
};

const SERVER_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function resolveAvatarUrl(url?: string | null) {
  if (!url) return "";

  return url.startsWith("http") ? url : `${SERVER_ORIGIN}${url}`;
}

const SETTING_LABELS: Record<keyof AppSettings, string> = {
  notifications: "Push notifications",
  emailUpdates: "Email updates",
  darkMode: "Dark mode",
  compactMode: "Compact mode",
};

type MeResponse = {
  success: boolean;
  message: string;
  data: {
    user: {
      preferences?: {
        pushNotifications?: boolean;
        emailUpdates?: boolean;
      };
    };
  };
};

const SettingToggle = ({
  enabled,
  onChange,
  label,
}: {
  enabled: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    aria-label={label}
    onClick={() => onChange(!enabled)}
    className={`relative h-7 w-12 shrink-0 rounded-full border transition ${
      enabled
        ? "border-cyan-400/40 bg-cyan-400/20"
        : "border-white/10 bg-white/5"
    }`}
  >
    <span
      className={`absolute top-1 h-5 w-5 rounded-full transition-all ${
        enabled
          ? "left-6 bg-cyan-300 shadow-lg shadow-cyan-400/30"
          : "left-1 bg-slate-500"
      }`}
    />
  </button>
);

export default function Settings() {
  const { user, token, logout } = useAuth();

  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [buttonDisabled, setButtonDisabled] = useState(false);

  useEffect(() => {
    applyThemeClasses(settings);
  }, []);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    const loadPreferences = async () => {
      try {
        const res = await api<MeResponse>("/auth/me", {
          method: "GET",
          token,
        });

        const preferences = res.data.user?.preferences;

        if (cancelled || !preferences) return;

        setSettings((previous) => {
          const next: AppSettings = {
            ...previous,
            notifications: preferences.pushNotifications !== false,
            emailUpdates: preferences.emailUpdates !== false,
          };

          saveSettings(next);
          applyThemeClasses(next);

          return next;
        });
      } catch {
      }
    };

    loadPreferences();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const syncNotificationPreferences = async (next: AppSettings) => {
    if (!token) return;

    try {
      await api("/notifications/preferences", {
        method: "PATCH",
        token,
        body: JSON.stringify({
          pushNotifications: next.notifications,
          emailUpdates: next.emailUpdates,
        }),
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to sync notification preferences",
      );
    }
  };

  const updateSetting = (key: keyof AppSettings, value: boolean) => {
    const next: AppSettings = { ...settings, [key]: value };

    setSettings(next);
    saveSettings(next);
    applyThemeClasses(next);

    toast.success(`${SETTING_LABELS[key]} ${value ? "enabled" : "disabled"}`);

    if (key === "notifications" || key === "emailUpdates") {
      syncNotificationPreferences(next);
    }
  };

  const onSaveSettings = async () => {
    if (buttonDisabled) return;

    try {
      setLoading(true);
      setButtonDisabled(true);

      await new Promise((resolve) => setTimeout(resolve, 400));

      saveSettings(settings);
      applyThemeClasses(settings);

      await syncNotificationPreferences(settings);

      toast.success("Settings saved successfully");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setLoading(false);
      setButtonDisabled(false);
    }
  };

      const onLogout = () => {
        logout();

        setLogoutConfirmOpen(false);

        toast.success("Logged out successfully");

        window.location.assign("/");
      };

  const avatarSrc = resolveAvatarUrl(user?.avatarUrl);

  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 top-0 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute right-0 top-1/4 h-[32rem] w-[32rem] rounded-full bg-violet-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 flex items-center justify-between">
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

          <div className="hidden items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 sm:flex">
            <Sparkles size={13} />
            Workspace Settings
          </div>
        </header>

        <section className="mb-6">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-cyan-400">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            CONTROL CENTER
          </div>

          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
            Settings
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
            Personalize your workspace experience and account preferences.
          </p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="space-y-5">
            <div className="glass rounded-3xl border border-white/10 p-6">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                  <Bell size={20} />
                </div>

                <div>
                  <h2 className="font-bold">Notifications</h2>

                  <p className="text-sm text-slate-500">
                    Choose how you want to stay updated.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div>
                    <p className="font-semibold">Push notifications</p>

                    <p className="mt-1 text-xs text-slate-500">
                      Get notified about important task activity.
                    </p>
                  </div>

                  <SettingToggle
                    label="Push notifications"
                    enabled={settings.notifications}
                    onChange={(value) => updateSetting("notifications", value)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div>
                    <p className="font-semibold">Email updates</p>

                    <p className="mt-1 text-xs text-slate-500">
                      Receive project and task updates by email.
                    </p>
                  </div>

                  <SettingToggle
                    label="Email updates"
                    enabled={settings.emailUpdates}
                    onChange={(value) => updateSetting("emailUpdates", value)}
                  />
                </div>
              </div>
            </div>

            <div className="glass rounded-3xl border border-white/10 p-6">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-400/10 text-violet-300">
                  <Moon size={20} />
                </div>

                <div>
                  <h2 className="font-bold">Appearance</h2>

                  <p className="text-sm text-slate-500">
                    Adjust how your workspace looks.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div>
                    <p className="font-semibold">Dark mode</p>

                    <p className="mt-1 text-xs text-slate-500">
                      {settings.darkMode
                        ? "Premium midnight workspace is enabled."
                        : "Soft dark workspace is enabled."}
                    </p>
                  </div>

                  <SettingToggle
                    label="Dark mode"
                    enabled={settings.darkMode}
                    onChange={(value) => updateSetting("darkMode", value)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div>
                    <p className="font-semibold">Compact mode</p>

                    <p className="mt-1 text-xs text-slate-500">
                      {settings.compactMode
                        ? "Spacing is reduced across the workspace."
                        : "Reduce spacing across task lists."}
                    </p>
                  </div>

                  <SettingToggle
                    label="Compact mode"
                    enabled={settings.compactMode}
                    onChange={(value) => updateSetting("compactMode", value)}
                  />
                </div>
              </div>
            </div>

            <div className="glass rounded-3xl border border-white/10 p-6">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300">
                  <ShieldCheck size={20} />
                </div>

                <div>
                  <h2 className="font-bold">Security</h2>

                  <p className="text-sm text-slate-500">
                    Manage your account security.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                    <Lock size={18} />
                  </div>

                  <div>
                    <p className="font-semibold">Authentication protected</p>

                    <p className="mt-1 text-xs text-slate-500">
                      Your session is protected with JWT authentication.
                    </p>
                  </div>

                  <Check size={18} className="ml-auto text-emerald-400" />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onSaveSettings}
              disabled={buttonDisabled || loading}
              className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-6 py-4 font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:-translate-y-0.5 hover:shadow-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/30 border-t-slate-950" />
                  Saving...
                </>
              ) : (
                <>
                  <Check size={18} />
                  Save Preferences
                </>
              )}
            </button>
          </section>

          <aside className="space-y-5">
            <div className="glass rounded-3xl border border-white/10 p-6">
              <div className="flex items-center gap-4">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 text-xl font-black text-slate-950">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={user?.name || "User"}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : (
                    initials
                  )}
                </div>

                <div className="min-w-0">
                  <p className="truncate font-bold">{user?.name}</p>

                  <p className="truncate text-xs text-slate-500">
                    {user?.email}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-400/10 text-red-300">
                  <LogOut size={16} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    Sign out of workspace
                  </p>

                  <p className="truncate text-xs text-slate-500">
                    End this session on this device.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(true)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-400/15"
              >
                <LogOut size={15} />
                Logout
              </button>
            </div>
          </aside>
        </div>
      </div>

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
