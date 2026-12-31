"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api";
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  INTERVIEW_ROUND_LABELS,
  JOB_TYPE_LABELS,
  REMINDER_TYPE_LABELS,
  SOURCE_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/formatters";
import {
  ApplicationStatusBadge,
  InterviewOutcomeBadge,
} from "@/components/ui/StatusBadge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Modal from "@/components/ui/Modal";
import ApplicationFormModal from "@/components/applications/ApplicationFormModal";
import type {
  ApplicationStatus,
  InterviewRound,
  JobApplication,
  ReminderType,
} from "@/types";

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;

  const [application, setApplication] = useState<JobApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [interviewModalOpen, setInterviewModalOpen] = useState(false);
  const [intTitle, setIntTitle] = useState("");
  const [intRound, setIntRound] = useState<InterviewRound>("TECHNICAL");
  const [intDate, setIntDate] = useState("");
  const [intDuration, setIntDuration] = useState("60");
  const [intInterviewer, setIntInterviewer] = useState("");
  const [savingInt, setSavingInt] = useState(false);

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [remTitle, setRemTitle] = useState("");
  const [remType, setRemType] = useState<ReminderType>("FOLLOW_UP");
  const [remDate, setRemDate] = useState("");
  const [savingRem, setSavingRem] = useState(false);

  const loadApplication = useCallback(async () => {
    if (!id) return;
    try {
      setError("");
      const data = await apiRequest<{
        success: boolean;
        application: JobApplication;
      }>(`/api/applications/${id}`);
      setApplication(data.application);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load application."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    apiRequest<{ success: boolean; application: JobApplication }>(
      `/api/applications/${id}`
    )
      .then((data) => {
        if (active) {
          setError("");
          setApplication(data.application);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiError ? err.message : "Failed to load application."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusChange = async (status: ApplicationStatus) => {
    if (!application) return;
    try {
      await apiRequest(`/api/applications/${application.id}/status`, {
        method: "PATCH",
        body: { status },
      });
      void loadApplication();
    } catch {
      setError("Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!application) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/applications/${application.id}`, { method: "DELETE" });
      router.push("/applications");
    } catch {
      setError("Failed to delete application.");
      setDeleting(false);
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!application || !intTitle.trim() || !intDate) return;
    setSavingInt(true);
    try {
      await apiRequest("/api/interviews", {
        method: "POST",
        body: {
          applicationId: application.id,
          title: intTitle.trim(),
          round: intRound,
          scheduledAt: new Date(intDate).toISOString(),
          durationMinutes: Number(intDuration) || 60,
          interviewerName: intInterviewer.trim() || null,
        },
      });
      setInterviewModalOpen(false);
      setIntTitle("");
      setIntDate("");
      setIntInterviewer("");
      void loadApplication();
    } catch {
      setError("Failed to schedule interview.");
    } finally {
      setSavingInt(false);
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!application || !remTitle.trim() || !remDate) return;
    setSavingRem(true);
    try {
      await apiRequest("/api/reminders", {
        method: "POST",
        body: {
          applicationId: application.id,
          title: remTitle.trim(),
          type: remType,
          dueAt: new Date(remDate).toISOString(),
        },
      });
      setReminderModalOpen(false);
      setRemTitle("");
      setRemDate("");
      void loadApplication();
    } catch {
      setError("Failed to create reminder.");
    } finally {
      setSavingRem(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#526174] gap-2">
        <Loader2 size={16} className="animate-spin text-[#3F6F68]" />
        Loading application...
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="bg-white rounded-xl border border-[#DCE3EB] p-8 text-center">
        <p className="text-sm text-red-700 mb-4">{error || "Application not found."}</p>
        <Link
          href="/applications"
          className="text-sm font-medium text-[#3F6F68] hover:underline"
        >
          Back to My Applications
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/applications"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526174] hover:text-[#172B4D] mb-4"
      >
        <ArrowLeft size={14} />
        Back to My Applications
      </Link>

      <div className="bg-white rounded-xl border border-[#DCE3EB] p-6 mb-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-semibold text-[#172B4D]">
                {application.companyName}
              </h1>
              <ApplicationStatusBadge status={application.status} />
            </div>
            <p className="text-base text-[#526174] mt-1">{application.jobTitle}</p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#8793A3] mt-3">
              <span className="inline-flex items-center gap-1">
                <MapPin size={13} />
                {application.location || WORK_MODE_LABELS[application.workMode]}
              </span>
              <span>{JOB_TYPE_LABELS[application.jobType]}</span>
              <span>{WORK_MODE_LABELS[application.workMode]}</span>
              <span>Source: {SOURCE_LABELS[application.source]}</span>
              {application.salaryRange && <span>{application.salaryRange}</span>}
              <span>Applied: {formatDate(application.appliedDate)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={application.status}
              onChange={(e) =>
                void handleStatusChange(e.target.value as ApplicationStatus)
              }
              className="px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] outline-none focus:border-[#3F6F68]"
            >
              {APPLICATION_STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {APPLICATION_STATUS_META[st].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] cursor-pointer"
            >
              <Pencil size={13} />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left main column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Interviews */}
          <section className="bg-white rounded-xl border border-[#DCE3EB]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE3EB]">
              <h2 className="text-sm font-semibold text-[#172B4D] inline-flex items-center gap-2">
                <CalendarClock size={16} className="text-[#3F6F68]" />
                Interview Rounds ({application.interviews?.length ?? 0})
              </h2>
              <button
                type="button"
                onClick={() => setInterviewModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#3F6F68] hover:text-[#315A54] cursor-pointer"
              >
                <Plus size={14} /> Schedule round
              </button>
            </div>
            {!application.interviews || application.interviews.length === 0 ? (
              <p className="text-xs text-[#8793A3] p-5">
                No interview rounds logged for this application yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#EDF1F5]">
                {application.interviews.map((i) => (
                  <li key={i.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#172B4D]">{i.title}</p>
                        <p className="text-xs text-[#526174] mt-0.5">
                          {INTERVIEW_ROUND_LABELS[i.round]} &middot;{" "}
                          {formatDateTime(i.scheduledAt)} ({i.durationMinutes} min)
                          {i.interviewerName ? ` · with ${i.interviewerName}` : ""}
                        </p>
                        {i.notes && (
                          <p className="text-xs text-[#526174] mt-1.5 whitespace-pre-wrap">
                            {i.notes}
                          </p>
                        )}
                      </div>
                      <InterviewOutcomeBadge outcome={i.outcome} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Job description */}
          <section className="bg-white rounded-xl border border-[#DCE3EB] p-5">
            <h2 className="text-sm font-semibold text-[#172B4D] mb-2">
              Job Description
            </h2>
            {application.jobDescription ? (
              <p className="text-sm text-[#526174] whitespace-pre-wrap leading-relaxed">
                {application.jobDescription}
              </p>
            ) : (
              <p className="text-xs text-[#8793A3]">
                No job description saved yet. Edit this application to paste it in.
              </p>
            )}
          </section>

          {/* Notes */}
          <section className="bg-white rounded-xl border border-[#DCE3EB] p-5">
            <h2 className="text-sm font-semibold text-[#172B4D] mb-2">Notes</h2>
            {application.notes ? (
              <p className="text-sm text-[#526174] whitespace-pre-wrap leading-relaxed">
                {application.notes}
              </p>
            ) : (
              <p className="text-xs text-[#8793A3]">No notes recorded yet.</p>
            )}
          </section>
        </div>

        {/* Right metadata column */}
        <div className="lg:col-span-4 space-y-5">
          <section className="bg-white rounded-xl border border-[#DCE3EB] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#172B4D]">Details</h2>
            {application.jobUrl && (
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3F6F68] hover:underline"
              >
                <ExternalLink size={13} /> Open job posting
              </a>
            )}
            <div className="text-xs space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8793A3]">Resume used</span>
                <span className="text-[#172B4D] font-medium inline-flex items-center gap-1">
                  <FileText size={12} />
                  {application.resume
                    ? `${application.resume.name} (v${application.resume.version})`
                    : "None linked"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8793A3]">Recruiter</span>
                <span className="text-[#172B4D]">
                  {application.recruiterName || "—"}
                </span>
              </div>
              {application.recruiterEmail && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#8793A3]">Email</span>
                  <a
                    href={`mailto:${application.recruiterEmail}`}
                    className="text-[#3F6F68] hover:underline inline-flex items-center gap-1 truncate"
                  >
                    <Mail size={12} />
                    {application.recruiterEmail}
                  </a>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8793A3]">Created</span>
                <span className="text-[#526174]">
                  {formatDate(application.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8793A3]">Updated</span>
                <span className="text-[#526174]">
                  {formatDate(application.updatedAt)}
                </span>
              </div>
            </div>
          </section>

          {/* Reminders */}
          <section className="bg-white rounded-xl border border-[#DCE3EB]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DCE3EB]">
              <h2 className="text-sm font-semibold text-[#172B4D]">Reminders</h2>
              <button
                type="button"
                onClick={() => setReminderModalOpen(true)}
                className="text-xs font-medium text-[#3F6F68] hover:underline cursor-pointer"
              >
                + Add
              </button>
            </div>
            {!application.reminders || application.reminders.length === 0 ? (
              <p className="text-xs text-[#8793A3] p-5">No reminders set.</p>
            ) : (
              <ul className="divide-y divide-[#EDF1F5]">
                {application.reminders.map((r) => (
                  <li key={r.id} className="px-5 py-3 text-xs">
                    <p
                      className={`font-medium ${
                        r.isCompleted
                          ? "line-through text-[#8793A3]"
                          : "text-[#172B4D]"
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="text-[#8793A3] mt-0.5">
                      {REMINDER_TYPE_LABELS[r.type]} &middot; {formatDate(r.dueAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Status history */}
          <section className="bg-white rounded-xl border border-[#DCE3EB] p-5">
            <h2 className="text-sm font-semibold text-[#172B4D] inline-flex items-center gap-1.5 mb-3">
              <History size={15} className="text-[#3F6F68]" />
              Status History
            </h2>
            <ol className="space-y-3 border-l border-[#DCE3EB] pl-3.5 ml-1">
              {application.statusHistory?.map((h) => (
                <li key={h.id} className="relative text-xs">
                  <span className="absolute -left-[19px] top-1 w-2 h-2 rounded-full bg-[#3F6F68]" />
                  <p className="font-medium text-[#172B4D]">
                    {h.fromStatus
                      ? `${APPLICATION_STATUS_META[h.fromStatus].label} → ${APPLICATION_STATUS_META[h.toStatus].label}`
                      : `Started as ${APPLICATION_STATUS_META[h.toStatus].label}`}
                  </p>
                  {h.note && <p className="text-[#526174] mt-0.5">{h.note}</p>}
                  <p className="text-[#8793A3] mt-0.5">
                    {formatDateTime(h.changedAt)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      <ApplicationFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={application}
        onSaved={() => void loadApplication()}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete application"
        description={`Permanently delete ${application.companyName} — ${application.jobTitle}?`}
      />

      <Modal
        open={interviewModalOpen}
        onClose={() => setInterviewModalOpen(false)}
        title="Schedule interview round"
      >
        <form onSubmit={handleScheduleInterview} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Round title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Technical Round 1"
              value={intTitle}
              onChange={(e) => setIntTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Round type
              </label>
              <select
                value={intRound}
                onChange={(e) => setIntRound(e.target.value as InterviewRound)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
              >
                {Object.entries(INTERVIEW_ROUND_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                min={10}
                max={480}
                value={intDuration}
                onChange={(e) => setIntDuration(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Date &amp; time *
            </label>
            <input
              type="datetime-local"
              required
              value={intDate}
              onChange={(e) => setIntDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Interviewer name
            </label>
            <input
              type="text"
              value={intInterviewer}
              onChange={(e) => setIntInterviewer(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInterviewModalOpen(false)}
              className="px-3.5 py-2 text-sm rounded-lg border border-[#DCE3EB] text-[#172B4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingInt}
              className="px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] text-white disabled:opacity-60"
            >
              {savingInt ? "Saving..." : "Schedule"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        title="Add in-app reminder"
      >
        <form onSubmit={handleAddReminder} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Follow up with recruiter"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Type
              </label>
              <select
                value={remType}
                onChange={(e) => setRemType(e.target.value as ReminderType)}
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
                value={remDate}
                onChange={(e) => setRemDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
          </div>
          <p className="text-[11px] text-[#8793A3]">
            Delivered as an in-app notification. Email delivery is not configured
            in this environment.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReminderModalOpen(false)}
              className="px-3.5 py-2 text-sm rounded-lg border border-[#DCE3EB] text-[#172B4D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingRem}
              className="px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] text-white disabled:opacity-60"
            >
              {savingRem ? "Saving..." : "Save reminder"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
