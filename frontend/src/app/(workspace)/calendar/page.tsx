"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Info,
  Plus,
  Trash2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { REMINDER_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/formatters";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import type { JobApplication, ReminderItem, ReminderType } from "@/types";

interface CalendarEvent {
  id: string;
  kind: "INTERVIEW" | "REMINDER" | "APPLICATION";
  date: string;
  title: string;
  subtitle: string;
  applicationId: string | null;
  isCompleted?: boolean;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [type, setType] = useState<ReminderType>("FOLLOW_UP");
  const [applicationId, setApplicationId] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ReminderItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [calRes, remRes, appRes] = await Promise.all([
        apiRequest<{
          success: boolean;
          events: CalendarEvent[];
          deliveryNote: string;
        }>("/api/reminders/calendar"),
        apiRequest<{ success: boolean; reminders: ReminderItem[] }>(
          "/api/reminders"
        ),
        apiRequest<{ success: boolean; applications: JobApplication[] }>(
          "/api/applications?limit=100"
        ),
      ]);
      setEvents(calRes.events);
      setDeliveryNote(calRes.deliveryNote);
      setReminders(remRes.reminders);
      setApplications(appRes.applications);
    } catch {
      setError("Failed to load calendar and reminders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{
        success: boolean;
        events: CalendarEvent[];
        deliveryNote: string;
      }>("/api/reminders/calendar"),
      apiRequest<{ success: boolean; reminders: ReminderItem[] }>(
        "/api/reminders"
      ),
      apiRequest<{ success: boolean; applications: JobApplication[] }>(
        "/api/applications?limit=100"
      ),
    ])
      .then(([calRes, remRes, appRes]) => {
        if (!active) return;
        setError("");
        setEvents(calRes.events);
        setDeliveryNote(calRes.deliveryNote);
        setReminders(remRes.reminders);
        setApplications(appRes.applications);
      })
      .catch(() => {
        if (active) setError("Failed to load calendar and reminders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: Date | null }> = [];
    for (let i = 0; i < firstDayOfMonth; i++) cells.push({ date: null });
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ date: new Date(year, month, day) });
    }
    return cells;
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const d = new Date(ev.date);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const list = map.get(key) || [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueAt) return;
    setSaving(true);
    try {
      await apiRequest("/api/reminders", {
        method: "POST",
        body: {
          title: title.trim(),
          description: description.trim() || null,
          dueAt: new Date(dueAt).toISOString(),
          type,
          applicationId: applicationId || null,
        },
      });
      setModalOpen(false);
      setTitle("");
      setDescription("");
      setDueAt("");
      setApplicationId("");
      void loadData();
    } catch {
      setError("Could not create reminder.");
    } finally {
      setSaving(false);
    }
  };

  const toggleReminder = async (rem: ReminderItem) => {
    try {
      await apiRequest(`/api/reminders/${rem.id}`, {
        method: "PATCH",
        body: { isCompleted: !rem.isCompleted },
      });
      void loadData();
    } catch {
      setError("Could not update reminder.");
    }
  };

  const handleDeleteReminder = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/reminders/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      void loadData();
    } catch {
      setError("Could not delete reminder.");
    }
  };

  const monthLabel = cursor.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const today = new Date();

  return (
    <div>
      <PageHeader
        title="Calendar & Reminders"
        description="Upcoming interviews, recruiter follow-ups, and application dates."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition cursor-pointer"
          >
            <Plus size={16} />
            New Reminder
          </button>
        }
      />

      {deliveryNote && (
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#DCE3EB] bg-white px-4 py-2.5 text-xs text-[#526174]">
          <Info size={14} className="text-[#3F6F68] mt-0.5 shrink-0" />
          <span>{deliveryNote}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Month grid */}
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#DCE3EB] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DCE3EB]">
            <h2 className="text-sm font-semibold text-[#172B4D]">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setCursor(
                    (c) => new Date(c.getFullYear(), c.getMonth() - 1, 1)
                  )
                }
                className="p-1.5 rounded-md border border-[#DCE3EB] text-[#526174] hover:bg-[#F7F8FA] cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setCursor(
                    (c) => new Date(c.getFullYear(), c.getMonth() + 1, 1)
                  )
                }
                className="p-1.5 rounded-md border border-[#DCE3EB] text-[#526174] hover:bg-[#F7F8FA] cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[#EDF1F5] bg-[#F7F8FA]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2 text-center text-[11px] font-medium text-[#8793A3]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#EDF1F5]">
            {calendarCells.map((cell, idx) => {
              if (!cell.date) {
                return <div key={idx} className="min-h-[86px] bg-[#FAFBFD]" />;
              }
              const key = `${cell.date.getFullYear()}-${cell.date.getMonth()}-${cell.date.getDate()}`;
              const dayEvents = eventsByDay.get(key) || [];
              const isToday =
                cell.date.getDate() === today.getDate() &&
                cell.date.getMonth() === today.getMonth() &&
                cell.date.getFullYear() === today.getFullYear();

              return (
                <div key={idx} className="min-h-[86px] p-1.5 bg-white">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium ${
                      isToday
                        ? "bg-[#3F6F68] text-white"
                        : "text-[#526174]"
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const badgeStyle =
                        ev.kind === "INTERVIEW"
                          ? "bg-[#E8EFED] text-[#2B524C] border-[#C2D6D1]"
                          : ev.kind === "REMINDER"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-sky-50 text-sky-700 border-sky-200";
                      const content = (
                        <div
                          className={`text-[10px] leading-tight px-1.5 py-0.5 rounded border truncate ${badgeStyle} ${
                            ev.isCompleted ? "opacity-50 line-through" : ""
                          }`}
                          title={ev.title}
                        >
                          {ev.title}
                        </div>
                      );
                      return ev.applicationId ? (
                        <Link
                          key={ev.id}
                          href={`/applications/${ev.applicationId}`}
                          className="block"
                        >
                          {content}
                        </Link>
                      ) : (
                        <div key={ev.id}>{content}</div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <p className="text-[10px] text-[#8793A3] pl-1">
                        +{dayEvents.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-5 py-2.5 border-t border-[#EDF1F5] flex items-center gap-4 text-[11px] text-[#526174]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#3F6F68]" /> Interview
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Reminder
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> Applied date
            </span>
          </div>
        </section>

        {/* Reminders list */}
        <section className="lg:col-span-4 bg-white rounded-xl border border-[#DCE3EB] flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#DCE3EB]">
            <h2 className="text-sm font-semibold text-[#172B4D]">
              Reminders &amp; Follow-ups
            </h2>
            <p className="text-[11px] text-[#8793A3]">
              {reminders.filter((r) => !r.isCompleted).length} pending
            </p>
          </div>
          <div className="flex-1 divide-y divide-[#EDF1F5] overflow-y-auto max-h-[540px]">
            {loading ? (
              <p className="text-xs text-[#8793A3] p-6 text-center">Loading...</p>
            ) : reminders.length === 0 ? (
              <div className="p-8 text-center">
                <CalendarDays size={22} className="mx-auto text-[#CBD5E1] mb-2" />
                <p className="text-xs font-medium text-[#172B4D]">No reminders yet</p>
                <p className="text-xs text-[#8793A3] mt-1">
                  Add recruiter follow-ups or deadline alerts to stay on schedule.
                </p>
              </div>
            ) : (
              reminders.map((rem) => (
                <div key={rem.id} className="px-4 py-3 flex items-start gap-2.5">
                  <button
                    type="button"
                    aria-label={rem.isCompleted ? "Mark incomplete" : "Mark complete"}
                    onClick={() => void toggleReminder(rem)}
                    className="mt-0.5 text-[#8793A3] hover:text-[#3F6F68] cursor-pointer shrink-0"
                  >
                    {rem.isCompleted ? (
                      <CheckCircle2 size={16} className="text-[#3F6F68]" />
                    ) : (
                      <Circle size={16} />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        rem.isCompleted
                          ? "line-through text-[#8793A3]"
                          : "text-[#172B4D]"
                      }`}
                    >
                      {rem.title}
                    </p>
                    <p className="text-xs text-[#526174] mt-0.5">
                      {REMINDER_TYPE_LABELS[rem.type]}
                      {rem.application ? ` · ${rem.application.companyName}` : ""}
                    </p>
                    <p className="text-[11px] text-[#8793A3] mt-0.5">
                      {formatDateTime(rem.dueAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete reminder"
                    onClick={() => setDeleteTarget(rem)}
                    className="p-1 text-[#8793A3] hover:text-red-600 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create in-app reminder"
      >
        <form onSubmit={handleCreateReminder} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Follow up with hiring manager"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ReminderType)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
              >
                {Object.entries(REMINDER_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Due date &amp; time *
              </label>
              <input
                type="datetime-local"
                required
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Linked application (optional)
            </label>
            <select
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
            >
              <option value="">None</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.companyName} — {a.jobTitle}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3.5 py-2 text-sm rounded-lg border border-[#DCE3EB] text-[#172B4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : "Create reminder"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteReminder}
        title="Delete reminder"
        description={`Remove the reminder "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
