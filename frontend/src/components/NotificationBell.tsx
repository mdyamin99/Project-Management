import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Bell, CheckCheck, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";

import { api } from "../services/api";
import { useAuth } from "../contexts";

type NotificationItem = {
  _id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
};

type NotificationsRes = {
  success: boolean;
  message: string;
  data: {
    notifications: NotificationItem[];
    unreadCount: number;
  };
};

function formatWhen(iso: string) {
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

const TYPE_STYLES: Record<string, string> = {
  TASK_CREATED: "bg-cyan-400/10 text-cyan-300",
  TASK_UPDATED: "bg-violet-400/10 text-violet-300",
  COMMENT_CREATED: "bg-amber-400/10 text-amber-300",
  MEMBER_ADDED: "bg-emerald-400/10 text-emerald-300",
  SYSTEM: "bg-white/[0.06] text-slate-300",
};

export default function NotificationBell() {
  const { token } = useAuth();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [isDesktop, setIsDesktop] = useState(false);
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(
    null,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousUnreadRef = useRef<number | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 640px)");

    const onChange = (event: MediaQueryListEvent) =>
      setIsDesktop(event.matches);

    setIsDesktop(mediaQuery.matches);
    mediaQuery.addEventListener("change", onChange);

    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  const updateAnchor = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;

    setAnchor({
      top: rect.bottom + 12,
      right: window.innerWidth - rect.right,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open || !isDesktop) return;

    updateAnchor();
    window.addEventListener("resize", updateAnchor);
    window.addEventListener("scroll", updateAnchor, true);

    return () => {
      window.removeEventListener("resize", updateAnchor);
      window.removeEventListener("scroll", updateAnchor, true);
    };
  }, [open, isDesktop, updateAnchor]);

  const loadNotifications = useCallback(async () => {
    if (!token) return;

    try {
      const res = await api<NotificationsRes>("/notifications", {
        method: "GET",
        token,
      });

      const items = Array.isArray(res.data?.notifications)
        ? res.data.notifications
        : [];

      const unread =
        typeof res.data?.unreadCount === "number" ? res.data.unreadCount : 0;

      setNotifications(items);
      setUnreadCount(unread);

      if (
        previousUnreadRef.current !== null &&
        unread > previousUnreadRef.current
      ) {
        const latestUnread = items.find((item) => !item.read);

        if (latestUnread) {
          toast.success(`New notification: ${latestUnread.title}`);
        }
      }

      previousUnreadRef.current = unread;
    } catch {
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadNotifications();

    const intervalId = setInterval(loadNotifications, 20000);

    return () => clearInterval(intervalId);
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;

    const onOutsidePress = (event: PointerEvent) => {
      const target = event.target as Node;

      const insideButton = containerRef.current?.contains(target);
      const insidePanel = panelRef.current?.contains(target);

      if (!insideButton && !insidePanel) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onOutsidePress);

    return () => document.removeEventListener("pointerdown", onOutsidePress);
  }, [open]);

  useEffect(() => {
    if (!open || isDesktop) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, isDesktop]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const onMarkAsRead = async (item: NotificationItem) => {
    if (!token || item.read) return;

    try {
      setProcessingId(item._id);

      await api(`/notifications/${item._id}/read`, {
        method: "PATCH",
        token,
      });

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === item._id
            ? { ...notification, read: true }
            : notification,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update notification",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const onMarkAllAsRead = async () => {
    if (!token || unreadCount === 0) return;

    try {
      setProcessingId("all");

      await api("/notifications/read-all", {
        method: "PATCH",
        token,
      });

      setNotifications((previous) =>
        previous.map((notification) => ({ ...notification, read: true })),
      );

      setUnreadCount(0);

      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update notifications",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const panel = (
    <>
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-[2px] sm:hidden"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-label="Notifications"
        className={[
          "flex flex-col overflow-hidden rounded-2xl border border-white/10",
          "bg-slate-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl",
          "animate-fade-in z-[60]",
          isDesktop
            ? // ✅ desktop: bell এর ঠিক নিচে dropdown (position inline style এ বসবে)
              "fixed w-96 max-w-[calc(100vw-2rem)] max-h-[calc(100vh-8rem)]"
            : // ✅ mobile: header এর নিচে full-width sheet
              "fixed inset-x-3 bottom-3 top-[5.25rem]",
        ].join(" ")}
        style={
          isDesktop && anchor
            ? { top: anchor.top, right: anchor.right }
            : undefined
        }
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-bold">Notifications</p>

            <p className="text-[11px] text-slate-500">
              {unreadCount > 0
                ? `${unreadCount} unread`
                : "You're all caught up"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onMarkAllAsRead}
              disabled={unreadCount === 0 || processingId === "all"}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-cyan-400 transition hover:bg-cyan-400/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {processingId === "all" ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <CheckCheck size={13} />
              )}
              Mark all read
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notifications"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.06] hover:text-white sm:hidden"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {loading ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="flex animate-pulse items-start gap-3 rounded-xl p-3"
                >
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-white/[0.05]" />

                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/2 rounded bg-white/[0.06]" />
                    <div className="h-3 w-3/4 rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Bell size={26} className="mx-auto text-slate-600" aria-hidden />

              <p className="mt-3 text-sm font-medium text-slate-300">
                No notifications yet
              </p>

              <p className="mt-1 text-xs text-slate-600">
                When a member creates a task or comments in your project, it
                will show up here.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => onMarkAsRead(item)}
                className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-white/[0.06] active:bg-white/[0.08] ${
                  item.read ? "opacity-60" : "bg-white/[0.03]"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    TYPE_STYLES[item.type] || TYPE_STYLES.SYSTEM
                  }`}
                >
                  <Bell size={16} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-white">
                      {item.title}
                    </span>

                    {!item.read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
                    )}
                  </span>

                  <span className="mt-0.5 block break-words text-xs leading-5 text-slate-400">
                    {item.message}
                  </span>

                  <span className="mt-1 block text-[11px] text-slate-600">
                    {formatWhen(item.createdAt)}
                    {processingId === item._id ? " · saving..." : ""}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </>
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative rounded-xl border border-white/10 bg-white/[0.03] p-3 text-slate-400 transition-all hover:bg-white/[0.06] hover:text-white active:scale-95 sm:p-2.5"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-400 px-1.5 text-[10px] font-bold text-slate-950 shadow-lg shadow-cyan-400/40">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && createPortal(panel, document.body)}
    </div>
  );
}
