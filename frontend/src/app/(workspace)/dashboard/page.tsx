"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  FileText,
  Plus,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  APPLICATION_STATUS_META,
  INTERVIEW_ROUND_LABELS,
  SOURCE_LABELS,
} from "@/lib/constants";
import { formatDateTime, formatShortDate } from "@/lib/formatters";
import PageHeader from "@/components/ui/PageHeader";
import { ApplicationStatusBadge } from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import ApplicationFormModal from "@/components/applications/ApplicationFormModal";
import type {
  ApplicationSource,
  ApplicationStatus,
  InterviewItem,
  ReminderItem,
} from "@/types";

interface DashboardResponse {
  metrics: {
    totalApplications: number;
    applicationsThisMonth: number;
    interviewsScheduled: number;
    offersReceived: number;
    rejectedApplications: number;
    responseRate: number;
    submittedCount: number;
    resumeCount: number;
  };
  statusBreakdown: Array<{ status: ApplicationStatus; count: number }>;
  monthlyActivity: Array<{ month: string; key: string; count: number }>;
  recentApplications: Array<{
    id: string;
    companyName: string;
    jobTitle: string;
    location: string | null;
    status: ApplicationStatus;
    source: ApplicationSource;
    appliedDate: string | null;
    createdAt: string;
  }>;
  upcomingInterviews: InterviewItem[];
  upcomingReminders: ReminderItem[];
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError("");
      const res = await apiRequest<DashboardResponse & { success: boolean }>(
        "/api/dashboard"
      );
      setData(res);
    } catch {
      setError("Failed to load dashboard metrics. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<DashboardResponse & { success: boolean }>("/api/dashboard")
      .then((res) => {
        if (!active) return;
        setError("");
        setData(res);
      })
      .catch(() => {
        if (active) {
          setError("Failed to load dashboard metrics. Please refresh and try again.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(" ")[0] || "there";

  const kpis = data
    ? [
        { label: "Total Applications", value: data.metrics.totalApplications, sub: `${data.metrics.submittedCount} submitted` },
        { label: "This Month", value: data.metrics.applicationsThisMonth, sub: "Applications tracked" },
        { label: "Upcoming Interviews", value: data.metrics.interviewsScheduled, sub: "Scheduled rounds" },
        { label: "Offers Received", value: data.metrics.offersReceived, sub: "Active offers" },
        { label: "Rejected", value: data.metrics.rejectedApplications, sub: "Closed roles" },
        { label: "Response Rate", value: `${data.metrics.responseRate}%`, sub: "Of submitted roles" },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="A live overview of your applications, interviews, and job-search momentum."
        actions={
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition cursor-pointer"
          >
            <Plus size={16} />
            Quick Add Application
          </button>
        }
      />

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 bg-white rounded-xl border border-[#DCE3EB] animate-pulse"
            />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Onboarding card for brand new accounts */}
          {data.metrics.totalApplications === 0 && (
            <section className="mb-6 bg-white rounded-xl border border-[#DCE3EB] p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="inline-block text-xs font-medium text-[#3F6F68] bg-[#E8EFED] px-2.5 py-1 rounded-md mb-2">
                    Getting started
                  </span>
                  <h2 className="text-base font-semibold text-[#172B4D]">
                    Set up your JobPilot workspace
                  </h2>
                  <p className="text-sm text-[#526174] mt-1 max-w-xl">
                    Every number on this dashboard is calculated directly from your
                    real database records. Start by adding your first application or
                    uploading a resume.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition cursor-pointer"
                  >
                    <Plus size={15} />
                    Add first application
                  </button>
                  <Link
                    href="/resumes"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] transition"
                  >
                    <FileText size={15} />
                    Upload resume
                  </Link>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-[#EDF1F5]">
                <div className="flex items-center gap-2 text-xs text-[#526174]">
                  <CheckCircle2 size={15} className="text-[#3F6F68]" />
                  <span>Account created &amp; secured</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#526174]">
                  <CheckCircle2
                    size={15}
                    className={
                      data.metrics.resumeCount > 0 ? "text-[#3F6F68]" : "text-[#CBD5E1]"
                    }
                  />
                  <span>
                    {data.metrics.resumeCount > 0
                      ? "Resume uploaded"
                      : "Upload a PDF resume"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#526174]">
                  <CheckCircle2 size={15} className="text-[#CBD5E1]" />
                  <span>Track your first job application</span>
                </div>
              </div>
            </section>
          )}

          {/* KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
            {kpis.map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-xl border border-[#DCE3EB] p-4"
              >
                <p className="text-xs font-medium text-[#526174] truncate">
                  {item.label}
                </p>
                <p className="text-2xl font-semibold text-[#172B4D] mt-1.5 tracking-tight">
                  {item.value}
                </p>
                <p className="text-[11px] text-[#8793A3] mt-1">{item.sub}</p>
              </div>
            ))}
          </div>

          {/* Charts row */}
          <div className="grid lg:grid-cols-12 gap-5 mb-6">
            <section className="lg:col-span-7 bg-white rounded-xl border border-[#DCE3EB] p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#172B4D]">
                    Monthly Activity
                  </h2>
                  <p className="text-xs text-[#8793A3]">
                    Applications added over the last 6 months
                  </p>
                </div>
                <Link
                  href="/analytics"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3F6F68] hover:text-[#315A54]"
                >
                  View analytics
                  <ArrowRight size={13} />
                </Link>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyActivity} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F5" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12, fill: "#8793A3" }}
                      axisLine={{ stroke: "#DCE3EB" }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#8793A3" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "#F7F8FA" }}
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #DCE3EB",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#172B4D",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Applications"
                      fill="#3F6F68"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lg:col-span-5 bg-white rounded-xl border border-[#DCE3EB] p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-[#172B4D]">
                  Pipeline Breakdown
                </h2>
                <p className="text-xs text-[#8793A3]">
                  Current applications by stage
                </p>
              </div>
              <div className="space-y-3">
                {data.statusBreakdown.map(({ status, count }) => {
                  const meta = APPLICATION_STATUS_META[status];
                  const pct =
                    data.metrics.totalApplications > 0
                      ? Math.round((count / data.metrics.totalApplications) * 100)
                      : 0;
                  return (
                    <div key={status}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-[#172B4D]">
                          {meta.label}
                        </span>
                        <span className="text-[#526174]">
                          {count}{" "}
                          <span className="text-[#8793A3]">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EDF1F5] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: meta.chartColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Bottom row */}
          <div className="grid lg:grid-cols-12 gap-5">
            <section className="lg:col-span-7 bg-white rounded-xl border border-[#DCE3EB] overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE3EB]">
                <h2 className="text-sm font-semibold text-[#172B4D]">
                  Recent Applications
                </h2>
                <Link
                  href="/applications"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3F6F68] hover:text-[#315A54]"
                >
                  View all
                  <ArrowRight size={13} />
                </Link>
              </div>
              {data.recentApplications.length === 0 ? (
                <EmptyState
                  icon={BriefcaseBusiness}
                  title="No applications yet"
                  description="Add your first job application to start tracking stages and follow-ups."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#EDF1F5] text-left text-xs font-medium text-[#8793A3]">
                        <th className="px-5 py-2.5">Company</th>
                        <th className="px-3 py-2.5">Role</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 hidden sm:table-cell">Source</th>
                        <th className="px-5 py-2.5 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF1F5]">
                      {data.recentApplications.map((app) => (
                        <tr
                          key={app.id}
                          className="hover:bg-[#F7F8FA]/80 transition"
                        >
                          <td className="px-5 py-3 font-medium text-[#172B4D]">
                            <Link
                              href={`/applications/${app.id}`}
                              className="hover:text-[#3F6F68]"
                            >
                              {app.companyName}
                            </Link>
                          </td>
                          <td className="px-3 py-3 text-[#526174]">
                            {app.jobTitle}
                          </td>
                          <td className="px-3 py-3">
                            <ApplicationStatusBadge status={app.status} />
                          </td>
                          <td className="px-3 py-3 text-xs text-[#526174] hidden sm:table-cell">
                            {SOURCE_LABELS[app.source]}
                          </td>
                          <td className="px-5 py-3 text-right text-xs text-[#8793A3] whitespace-nowrap">
                            {formatShortDate(app.appliedDate || app.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-xl border border-[#DCE3EB] overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE3EB]">
                  <h2 className="text-sm font-semibold text-[#172B4D]">
                    Upcoming Interviews
                  </h2>
                  <Link
                    href="/interview-prep"
                    className="text-xs font-medium text-[#3F6F68] hover:text-[#315A54]"
                  >
                    Manage
                  </Link>
                </div>
                {data.upcomingInterviews.length === 0 ? (
                  <EmptyState
                    icon={CalendarClock}
                    title="No interviews scheduled"
                    description="When you schedule interview rounds, they will show up here."
                  />
                ) : (
                  <ul className="divide-y divide-[#EDF1F5]">
                    {data.upcomingInterviews.map((item) => (
                      <li key={item.id} className="px-5 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#172B4D] truncate">
                              {item.application?.companyName} — {item.title}
                            </p>
                            <p className="text-xs text-[#526174] mt-0.5">
                              {INTERVIEW_ROUND_LABELS[item.round]} &middot;{" "}
                              {item.durationMinutes} min
                            </p>
                          </div>
                          <span className="text-xs text-[#3F6F68] font-medium shrink-0 whitespace-nowrap">
                            {formatDateTime(item.scheduledAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-xl border border-[#DCE3EB] overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#DCE3EB]">
                  <h2 className="text-sm font-semibold text-[#172B4D]">
                    Pending Follow-ups
                  </h2>
                  <Link
                    href="/calendar"
                    className="text-xs font-medium text-[#3F6F68] hover:text-[#315A54]"
                  >
                    Calendar
                  </Link>
                </div>
                {data.upcomingReminders.length === 0 ? (
                  <div className="px-5 py-6 text-center text-xs text-[#8793A3]">
                    <TrendingUp size={18} className="mx-auto mb-1.5 text-[#CBD5E1]" />
                    No pending reminders. Schedule follow-ups from Calendar or any
                    application page.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#EDF1F5]">
                    {data.upcomingReminders.map((rem) => (
                      <li key={rem.id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#172B4D] truncate">
                            {rem.title}
                          </p>
                          {rem.application && (
                            <p className="text-xs text-[#526174] truncate">
                              {rem.application.companyName}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-[#8793A3] whitespace-nowrap">
                          {formatShortDate(rem.dueAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </>
      ) : null}

      <ApplicationFormModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSaved={() => void loadDashboard()}
      />
    </div>
  );
}
