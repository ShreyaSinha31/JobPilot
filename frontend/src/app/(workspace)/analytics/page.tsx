"use client";

import { useEffect, useState } from "react";
import { BarChart3, Info } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/api";
import {
  APPLICATION_STATUS_META,
  SOURCE_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/EmptyState";
import type { ApplicationSource, ApplicationStatus, WorkMode } from "@/types";

interface AnalyticsResponse {
  summary: {
    totalApplications: number;
    submittedApplications: number;
    respondedApplications: number;
    reachedInterview: number;
    offersReceived: number;
    totalInterviews: number;
    responseRate: number;
    interviewConversionRate: number;
    offerConversionRate: number;
    interviewToOfferRate: number;
  };
  byStatus: Array<{ status: ApplicationStatus; count: number }>;
  byMonth: Array<{ key: string; month: string; applications: number; interviews: number }>;
  bySource: Array<{ source: ApplicationSource; count: number }>;
  byWorkMode: Array<{ workMode: WorkMode; count: number }>;
  byRole: Array<{ role: string; count: number }>;
  methodology: Record<string, string>;
}

const SOURCE_COLORS = [
  "#3F6F68",
  "#4A7FA7",
  "#5C6B9E",
  "#B7832F",
  "#2F7D57",
  "#8793A3",
  "#B55252",
];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<AnalyticsResponse & { success: boolean }>("/api/analytics")
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setError("Could not load analytics data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div>
        <PageHeader title="Analytics" description="Live metrics calculated from PostgreSQL." />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white rounded-xl border border-[#DCE3EB] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div>
        <PageHeader title="Analytics" />
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || "Analytics unavailable."}
        </div>
      </div>
    );
  }

  const statusChartData = data.byStatus
    .filter((s) => s.count > 0)
    .map((s) => ({
      name: APPLICATION_STATUS_META[s.status].label,
      count: s.count,
      color: APPLICATION_STATUS_META[s.status].chartColor,
    }));

  const sourceChartData = data.bySource.map((s) => ({
    name: SOURCE_LABELS[s.source],
    value: s.count,
  }));

  const workModeData = data.byWorkMode.map((w) => ({
    name: WORK_MODE_LABELS[w.workMode],
    count: w.count,
  }));

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Real-time conversion funnels and job-search trends computed from your stored applications."
      />

      {data.summary.totalApplications === 0 ? (
        <div className="bg-white rounded-xl border border-[#DCE3EB]">
          <EmptyState
            icon={BarChart3}
            title="Not enough data yet"
            description="Once you start tracking job applications, real conversion rates and trends will appear here."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl border border-[#DCE3EB] p-4">
              <p className="text-xs font-medium text-[#526174]">Total Applications</p>
              <p className="text-2xl font-semibold text-[#172B4D] mt-1">
                {data.summary.totalApplications}
              </p>
              <p className="text-[11px] text-[#8793A3] mt-1">
                {data.summary.submittedApplications} submitted (excl. Wishlist)
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#DCE3EB] p-4">
              <p className="text-xs font-medium text-[#526174]">Response Rate</p>
              <p className="text-2xl font-semibold text-[#172B4D] mt-1">
                {data.summary.responseRate}%
              </p>
              <p className="text-[11px] text-[#8793A3] mt-1">
                {data.summary.respondedApplications} responded
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#DCE3EB] p-4">
              <p className="text-xs font-medium text-[#526174]">Interview Conversion</p>
              <p className="text-2xl font-semibold text-[#172B4D] mt-1">
                {data.summary.interviewConversionRate}%
              </p>
              <p className="text-[11px] text-[#8793A3] mt-1">
                {data.summary.reachedInterview} roles ({data.summary.totalInterviews} rounds)
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#DCE3EB] p-4">
              <p className="text-xs font-medium text-[#526174]">Offer Conversion</p>
              <p className="text-2xl font-semibold text-[#172B4D] mt-1">
                {data.summary.offerConversionRate}%
              </p>
              <p className="text-[11px] text-[#8793A3] mt-1">
                {data.summary.offersReceived} offers ({data.summary.interviewToOfferRate}% of interviews)
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 mb-5">
            <section className="lg:col-span-8 bg-white rounded-xl border border-[#DCE3EB] p-5">
              <h2 className="text-sm font-semibold text-[#172B4D]">
                Applications &amp; Interviews per Month
              </h2>
              <p className="text-xs text-[#8793A3] mb-4">Trailing 12 months</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.byMonth} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F5" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#8793A3" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#8793A3" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #DCE3EB",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Line
                      type="monotone"
                      dataKey="applications"
                      name="Applications"
                      stroke="#3F6F68"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="interviews"
                      name="Interviews"
                      stroke="#4A7FA7"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lg:col-span-4 bg-white rounded-xl border border-[#DCE3EB] p-5">
              <h2 className="text-sm font-semibold text-[#172B4D]">
                Application Sources
              </h2>
              <p className="text-xs text-[#8793A3] mb-4">Where roles came from</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {sourceChartData.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <div className="grid lg:grid-cols-12 gap-5 mb-5">
            <section className="lg:col-span-6 bg-white rounded-xl border border-[#DCE3EB] p-5">
              <h2 className="text-sm font-semibold text-[#172B4D] mb-4">
                Applications by Status
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDF1F5" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#8793A3" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#8793A3" }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Applications" radius={[4, 4, 0, 0]} maxBarSize={36}>
                      {statusChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lg:col-span-6 bg-white rounded-xl border border-[#DCE3EB] p-5">
              <h2 className="text-sm font-semibold text-[#172B4D] mb-4">
                Top Job Roles &amp; Work Mode
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-medium text-[#526174] mb-2">Top Roles</p>
                  <ul className="space-y-2">
                    {data.byRole.map((item) => (
                      <li
                        key={item.role}
                        className="flex items-center justify-between text-xs border-b border-[#EDF1F5] pb-1.5"
                      >
                        <span className="text-[#172B4D] truncate pr-2">{item.role}</span>
                        <span className="font-semibold text-[#3F6F68]">{item.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#526174] mb-2">Work Mode</p>
                  <ul className="space-y-2">
                    {workModeData.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between text-xs border-b border-[#EDF1F5] pb-1.5"
                      >
                        <span className="text-[#172B4D]">{item.name}</span>
                        <span className="font-semibold text-[#526174]">{item.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>

          <section className="bg-white rounded-xl border border-[#DCE3EB] p-5">
            <h2 className="text-sm font-semibold text-[#172B4D] inline-flex items-center gap-1.5 mb-3">
              <Info size={15} className="text-[#3F6F68]" />
              Metric Calculation Methodology
            </h2>
            <dl className="grid sm:grid-cols-2 gap-3 text-xs">
              {Object.entries(data.methodology).map(([key, desc]) => (
                <div key={key} className="p-3 rounded-lg bg-[#F7F8FA] border border-[#EDF1F5]">
                  <dt className="font-semibold text-[#172B4D] capitalize">
                    {key.replace(/([A-Z])/g, " $1").trim()}
                  </dt>
                  <dd className="text-[#526174] mt-0.5 leading-relaxed">{desc}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
  );
}
