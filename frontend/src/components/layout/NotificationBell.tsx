"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/formatters";
import type { NotificationItem } from "@/types";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{
        success: boolean;
        notifications: NotificationItem[];
        unreadCount: number;
      }>("/api/notifications");
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Quietly fail on background poll
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const data = await apiRequest<{
          success: boolean;
          notifications: NotificationItem[];
          unreadCount: number;
        }>("/api/notifications");
        if (!active) return;
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      } catch {
        // Ignore transient poll errors
      }
    };
    void poll();
    const timer = window.setInterval(poll, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void loadNotifications();
  };

  const handleMarkRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // noop
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/api/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // noop
    }
  };

  const handleDelete = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    try {
      await apiRequest(`/api/notifications/${id}`, { method: "DELETE" });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (target && !target.isRead) setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // noop
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="In-app notifications"
        className="relative p-2 rounded-lg text-[#526174] hover:text-[#172B4D] hover:bg-[#F7F8FA] transition cursor-pointer"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#3F6F68] text-white text-[10px] font-semibold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-4 sm:right-0 top-14 sm:top-full sm:mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white rounded-xl border border-[#DCE3EB] shadow-[0_8px_24px_rgba(23,43,77,0.1)] z-40 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#DCE3EB]">
            <div>
              <h3 className="text-sm font-semibold text-[#172B4D]">
                Notifications
              </h3>
              <p className="text-[11px] text-[#8793A3]">
                In-app alerts only (email disabled)
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#3F6F68] hover:text-[#315A54] cursor-pointer"
              >
                <CheckCheck size={14} />
                Read all
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#EDF1F5]">
            {loading && notifications.length === 0 ? (
              <p className="text-xs text-[#8793A3] text-center py-6">
                Loading notifications...
              </p>
            ) : notifications.length === 0 ? (
              <p className="text-xs text-[#8793A3] text-center py-8 px-4">
                You are all caught up. Upcoming interviews and due reminders will
                appear here.
              </p>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`px-4 py-3 text-xs transition ${
                    item.isRead ? "bg-white" : "bg-[#E8EFED]/45"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {item.linkUrl ? (
                        <Link
                          href={item.linkUrl}
                          onClick={() => {
                            if (!item.isRead) void handleMarkRead(item.id);
                            setOpen(false);
                          }}
                          className="font-medium text-[#172B4D] hover:text-[#3F6F68] block truncate"
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <p className="font-medium text-[#172B4D] truncate">
                          {item.title}
                        </p>
                      )}
                      <p className="text-[#526174] mt-0.5 leading-relaxed">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-[#8793A3] mt-1">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete notification"
                      onClick={() => void handleDelete(item.id)}
                      className="p-1 text-[#8793A3] hover:text-red-600 rounded cursor-pointer shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
