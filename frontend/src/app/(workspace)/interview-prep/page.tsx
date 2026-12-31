"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api";
import { INTERVIEW_OUTCOME_META, INTERVIEW_ROUND_LABELS } from "@/lib/constants";
import { formatDateTime, toDateTimeLocalValue } from "@/lib/formatters";
import PageHeader from "@/components/ui/PageHeader";
import { InterviewOutcomeBadge } from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import type {
  InterviewItem,
  InterviewOutcome,
  InterviewRound,
  JobApplication,
} from "@/types";

type Tab = "interviews" | "assistant";
type Scope = "upcoming" | "past" | "all";

interface AiStatus {
  configured: boolean;
  provider: string | null;
  model: string | null;
  message: string;
}

const AI_TASKS = [
  { id: "interview_questions", label: "Interview Questions" },
  { id: "interview_prep", label: "Interview Prep Plan" },
  { id: "resume_match", label: "Resume-to-Job Match" },
  { id: "skill_gap", label: "Skill Gap Analysis" },
  { id: "resume_analysis", label: "Resume Analysis" },
  { id: "jd_analysis", label: "JD Breakdown" },
  { id: "resume_suggestions", label: "Resume Suggestions" },
  { id: "follow_up_message", label: "Follow-up Message" },
] as const;

export default function InterviewPrepPage() {
  const [tab, setTab] = useState<Tab>("interviews");
  const [scope, setScope] = useState<Scope>("upcoming");
  const [interviews, setInterviews] = useState<InterviewItem[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InterviewItem | null>(null);
  const [formAppId, setFormAppId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formRound, setFormRound] = useState<InterviewRound>("TECHNICAL");
  const [formDate, setFormDate] = useState("");
  const [formDuration, setFormDuration] = useState("60");
  const [formUrl, setFormUrl] = useState("");
  const [formInterviewer, setFormInterviewer] = useState("");
  const [formOutcome, setFormOutcome] = useState<InterviewOutcome>("PENDING");
  const [formNotes, setFormNotes] = useState("");
  const [formQuestions, setFormQuestions] = useState("");
  const [formFeedback, setFormFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InterviewItem | null>(null);

  // AI assistant state
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [aiTask, setAiTask] = useState<string>("interview_questions");
  const [aiCompany, setAiCompany] = useState("");
  const [aiRole, setAiRole] = useState("");
  const [aiResumeText, setAiResumeText] = useState("");
  const [aiJdText, setAiJdText] = useState("");
  const [aiRecruiter, setAiRecruiter] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResult, setAiResult] = useState<{
    content: string;
    model: string;
    disclaimer: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [intRes, appRes, aiRes] = await Promise.all([
        apiRequest<{ success: boolean; interviews: InterviewItem[] }>(
          `/api/interviews?scope=${scope}`
        ),
        apiRequest<{ success: boolean; applications: JobApplication[] }>(
          "/api/applications?limit=100"
        ),
        apiRequest<AiStatus & { success: boolean }>("/api/ai/status"),
      ]);
      setInterviews(intRes.interviews);
      setApplications(appRes.applications);
      setAiStatus(aiRes);
    } catch {
      setError("Failed to load interview data.");
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<{ success: boolean; interviews: InterviewItem[] }>(
        `/api/interviews?scope=${scope}`
      ),
      apiRequest<{ success: boolean; applications: JobApplication[] }>(
        "/api/applications?limit=100"
      ),
      apiRequest<AiStatus & { success: boolean }>("/api/ai/status"),
    ])
      .then(([intRes, appRes, aiRes]) => {
        if (!active) return;
        setError("");
        setInterviews(intRes.interviews);
        setApplications(appRes.applications);
        setAiStatus(aiRes);
      })
      .catch(() => {
        if (active) setError("Failed to load interview data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope]);

  const openModal = (item?: InterviewItem) => {
    setEditing(item || null);
    setFormAppId(item?.applicationId || applications[0]?.id || "");
    setFormTitle(item?.title || "");
    setFormRound(item?.round || "TECHNICAL");
    setFormDate(item ? toDateTimeLocalValue(item.scheduledAt) : "");
    setFormDuration(String(item?.durationMinutes || 60));
    setFormUrl(item?.meetingUrl || "");
    setFormInterviewer(item?.interviewerName || "");
    setFormOutcome(item?.outcome || "PENDING");
    setFormNotes(item?.notes || "");
    setFormQuestions(item?.questionsAsked || "");
    setFormFeedback(item?.feedback || "");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...(editing ? {} : { applicationId: formAppId }),
        title: formTitle.trim(),
        round: formRound,
        scheduledAt: new Date(formDate).toISOString(),
        durationMinutes: Number(formDuration) || 60,
        meetingUrl: formUrl.trim() || null,
        interviewerName: formInterviewer.trim() || null,
        outcome: formOutcome,
        notes: formNotes.trim() || null,
        questionsAsked: formQuestions.trim() || null,
        feedback: formFeedback.trim() || null,
      };
      if (editing) {
        await apiRequest(`/api/interviews/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
      } else {
        await apiRequest("/api/interviews", {
          method: "POST",
          body: payload,
        });
      }
      setModalOpen(false);
      void loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save interview.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/api/interviews/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      void loadData();
    } catch {
      setError("Could not delete interview.");
    }
  };

  const handleRunAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    try {
      const res = await apiRequest<{
        success: boolean;
        content: string;
        model: string;
        disclaimer: string;
      }>("/api/ai/assist", {
        method: "POST",
        body: {
          task: aiTask,
          companyName: aiCompany || undefined,
          jobTitle: aiRole || undefined,
          recruiterName: aiRecruiter || undefined,
          resumeText: aiResumeText || undefined,
          jobDescription: aiJdText || undefined,
        },
      });
      setAiResult(res);
    } catch (err) {
      setAiError(
        err instanceof ApiError ? err.message : "AI request failed."
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Interview Preparation"
        description="Manage multiple interview rounds, track feedback, and use optional AI prep assistance."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#DCE3EB] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setTab("interviews")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  tab === "interviews"
                    ? "bg-[#E8EFED] text-[#2B524C]"
                    : "text-[#526174] hover:text-[#172B4D]"
                }`}
              >
                Interviews
              </button>
              <button
                type="button"
                onClick={() => setTab("assistant")}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
                  tab === "assistant"
                    ? "bg-[#E8EFED] text-[#2B524C]"
                    : "text-[#526174] hover:text-[#172B4D]"
                }`}
              >
                <Sparkles size={13} /> AI Assistant
              </button>
            </div>
            {tab === "interviews" && (
              <button
                type="button"
                onClick={() => openModal()}
                disabled={applications.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition disabled:opacity-50 cursor-pointer"
              >
                <Plus size={16} /> Schedule
              </button>
            )}
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {tab === "interviews" ? (
        <>
          <div className="flex items-center gap-2 mb-4">
            {(["upcoming", "past", "all"] as Scope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition capitalize cursor-pointer ${
                  scope === s
                    ? "bg-[#172B4D] text-white border-[#172B4D]"
                    : "bg-white text-[#526174] border-[#DCE3EB] hover:bg-[#F7F8FA]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="bg-white rounded-xl border border-[#DCE3EB] p-8 text-center text-sm text-[#8793A3]">
              Loading interviews...
            </div>
          ) : interviews.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#DCE3EB]">
              <EmptyState
                icon={CalendarClock}
                title="No interviews found"
                description={
                  applications.length === 0
                    ? "Add a job application first, then schedule interview rounds here."
                    : `No ${scope} interviews recorded yet.`
                }
                action={
                  applications.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => openModal()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] text-white cursor-pointer"
                    >
                      <Plus size={15} /> Schedule interview
                    </button>
                  ) : (
                    <Link
                      href="/applications"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] text-white"
                    >
                      Go to Applications
                    </Link>
                  )
                }
              />
            </div>
          ) : (
            <div className="space-y-3">
              {interviews.map((item) => (
                <article
                  key={item.id}
                  className="bg-white rounded-xl border border-[#DCE3EB] p-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="text-sm font-semibold text-[#172B4D]">
                          {item.application?.companyName} — {item.title}
                        </h3>
                        <InterviewOutcomeBadge outcome={item.outcome} />
                      </div>
                      <p className="text-xs text-[#526174] mt-1">
                        {item.application?.jobTitle} &middot;{" "}
                        {INTERVIEW_ROUND_LABELS[item.round]} &middot;{" "}
                        {formatDateTime(item.scheduledAt)} ({item.durationMinutes} min)
                        {item.interviewerName
                          ? ` · Interviewer: ${item.interviewerName}`
                          : ""}
                      </p>

                      {item.meetingUrl && (
                        <a
                          href={item.meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#3F6F68] hover:underline mt-2"
                        >
                          <ExternalLink size={12} /> Join meeting
                        </a>
                      )}

                      {(item.notes || item.questionsAsked || item.feedback) && (
                        <div className="grid sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-[#EDF1F5] text-xs">
                          {item.notes && (
                            <div>
                              <p className="font-medium text-[#172B4D] mb-0.5">Notes</p>
                              <p className="text-[#526174] whitespace-pre-wrap">{item.notes}</p>
                            </div>
                          )}
                          {item.questionsAsked && (
                            <div>
                              <p className="font-medium text-[#172B4D] mb-0.5">
                                Questions Asked
                              </p>
                              <p className="text-[#526174] whitespace-pre-wrap">
                                {item.questionsAsked}
                              </p>
                            </div>
                          )}
                          {item.feedback && (
                            <div>
                              <p className="font-medium text-[#172B4D] mb-0.5">Feedback</p>
                              <p className="text-[#526174] whitespace-pre-wrap">
                                {item.feedback}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openModal(item)}
                        className="p-1.5 rounded-md text-[#8793A3] hover:text-[#172B4D] hover:bg-[#F7F8FA] cursor-pointer"
                        aria-label="Edit interview"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 rounded-md text-[#8793A3] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete interview"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        /* AI Career Assistant Tab */
        <div className="space-y-5">
          {aiStatus && !aiStatus.configured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <AlertCircle size={18} className="text-amber-700 mt-0.5 shrink-0" />
              <div className="text-xs text-amber-900 space-y-1">
                <p className="font-semibold">AI provider not configured</p>
                <p className="leading-relaxed">{aiStatus.message}</p>
                <p className="font-mono text-[11px] bg-white/70 border border-amber-200 rounded px-2 py-1 inline-block mt-1">
                  AI_PROVIDER=gemini | AI_API_KEY=your_key | AI_MODEL=gemini-2.5-flash
                </p>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleRunAi}
              className="lg:col-span-5 bg-white rounded-xl border border-[#DCE3EB] p-5 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  Assistant task
                </label>
                <select
                  value={aiTask}
                  onChange={(e) => setAiTask(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
                >
                  {AI_TASKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={aiCompany}
                    onChange={(e) => setAiCompany(e.target.value)}
                    placeholder="e.g. Stripe"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Job title
                  </label>
                  <input
                    type="text"
                    value={aiRole}
                    onChange={(e) => setAiRole(e.target.value)}
                    placeholder="e.g. SDE I"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
                  />
                </div>
              </div>

              {aiTask === "follow_up_message" && (
                <div>
                  <label className="block text-xs font-medium text-[#526174] mb-1">
                    Recruiter name (optional)
                  </label>
                  <input
                    type="text"
                    value={aiRecruiter}
                    onChange={(e) => setAiRecruiter(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  Resume text
                </label>
                <textarea
                  rows={4}
                  value={aiResumeText}
                  onChange={(e) => setAiResumeText(e.target.value)}
                  placeholder="Paste plain text from your resume..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#526174] mb-1">
                  Job description
                </label>
                <textarea
                  rows={4}
                  value={aiJdText}
                  onChange={(e) => setAiJdText(e.target.value)}
                  placeholder="Paste the job description..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
                />
              </div>

              <button
                type="submit"
                disabled={aiLoading || !aiStatus?.configured}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition disabled:opacity-50 cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Sparkles size={15} />
                )}
                {aiLoading ? "Generating..." : "Run AI Assistant"}
              </button>
              <p className="text-[11px] text-[#8793A3]">
                All AI calls run on the backend with rate limiting. No fake
                responses are ever returned.
              </p>
            </form>

            <section className="lg:col-span-7 bg-white rounded-xl border border-[#DCE3EB] p-6 min-h-[360px]">
              <h2 className="text-sm font-semibold text-[#172B4D] mb-3">
                Assistant Output
              </h2>
              {aiError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {aiError}
                </div>
              )}
              {aiResult ? (
                <div className="space-y-4">
                  <div className="text-sm text-[#172B4D] whitespace-pre-wrap leading-relaxed">
                    {aiResult.content}
                  </div>
                  <div className="pt-3 border-t border-[#EDF1F5] text-[11px] text-[#8793A3]">
                    Model: {aiResult.model} &middot; {aiResult.disclaimer}
                  </div>
                </div>
              ) : (
                !aiError && (
                  <p className="text-xs text-[#8793A3] leading-relaxed">
                    Choose a task on the left and supply your real resume text or
                    job description to generate grounded suggestions.
                  </p>
                )
              )}
            </section>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit interview round" : "Schedule interview"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          {!editing && (
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Application *
              </label>
              <select
                required
                value={formAppId}
                onChange={(e) => setFormAppId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
              >
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.companyName} — {a.jobTitle}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Round title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. System Design"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Round type
              </label>
              <select
                value={formRound}
                onChange={(e) => setFormRound(e.target.value as InterviewRound)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
              >
                {Object.entries(INTERVIEW_ROUND_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Date &amp; time *
              </label>
              <input
                type="datetime-local"
                required
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Duration (min)
              </label>
              <input
                type="number"
                min={10}
                max={480}
                value={formDuration}
                onChange={(e) => setFormDuration(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Interviewer name
              </label>
              <input
                type="text"
                value={formInterviewer}
                onChange={(e) => setFormInterviewer(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526174] mb-1">
                Outcome
              </label>
              <select
                value={formOutcome}
                onChange={(e) => setFormOutcome(e.target.value as InterviewOutcome)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white outline-none focus:border-[#3F6F68]"
              >
                {Object.entries(INTERVIEW_OUTCOME_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Meeting URL
            </label>
            <input
              type="url"
              placeholder="https://meet.google.com/..."
              value={formUrl}
              onChange={(e) => setFormUrl(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Questions asked
            </label>
            <textarea
              rows={2}
              value={formQuestions}
              onChange={(e) => setFormQuestions(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] outline-none focus:border-[#3F6F68]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526174] mb-1">
              Feedback / reflection
            </label>
            <textarea
              rows={2}
              value={formFeedback}
              onChange={(e) => setFormFeedback(e.target.value)}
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
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving..." : "Save interview"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete interview"
        description={`Delete "${deleteTarget?.title}" for ${deleteTarget?.application?.companyName}?`}
      />
    </div>
  );
}
