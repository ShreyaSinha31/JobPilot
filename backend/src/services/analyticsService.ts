import prisma from "../config/prisma.js";
import type { ApplicationStatus } from "../generated/prisma/client.js";

const RESPONSE_STATUSES = new Set<ApplicationStatus>([
  "ASSESSMENT",
  "INTERVIEW",
  "HR_ROUND",
  "OFFER",
  "REJECTED",
]);

const INTERVIEW_STAGE_STATUSES = new Set<ApplicationStatus>([
  "INTERVIEW",
  "HR_ROUND",
  "OFFER",
]);

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

function buildRecentMonths(count: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(monthKey(d));
  }
  return keys;
}

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

/**
 * Computes dashboard summary directly from PostgreSQL records.
 *
 * Metric definitions:
 * - totalApplications: count of all JobApplication rows owned by the user.
 * - appliedThisMonth: applications whose appliedDate (or createdAt if wishlist) falls in the current UTC month.
 * - interviewsScheduled: count of upcoming Interview rows with outcome PENDING or RESCHEDULED.
 * - offersReceived: count of applications currently in OFFER status.
 * - rejectedApplications: count of applications currently in REJECTED status.
 * - responseRate: % of submitted (non-WISHLIST) applications that have moved to
 *   ASSESSMENT, INTERVIEW, HR_ROUND, OFFER, or REJECTED.
 */
export async function getDashboardData(userId: string) {
  const now = new Date();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const [applications, upcomingInterviews, pendingReminders, unreadNotifications, resumeCount] =
    await Promise.all([
      prisma.jobApplication.findMany({
        where: { userId },
        select: {
          id: true,
          companyName: true,
          jobTitle: true,
          location: true,
          status: true,
          source: true,
          appliedDate: true,
          createdAt: true,
          updatedAt: true,
          workMode: true,
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.interview.findMany({
        where: {
          userId,
          scheduledAt: { gte: now },
          outcome: { in: ["PENDING", "RESCHEDULED"] },
        },
        include: {
          application: {
            select: { id: true, companyName: true, jobTitle: true, status: true },
          },
        },
        orderBy: { scheduledAt: "asc" },
        take: 5,
      }),
      prisma.reminder.findMany({
        where: { userId, isCompleted: false },
        include: {
          application: {
            select: { id: true, companyName: true, jobTitle: true },
          },
        },
        orderBy: { dueAt: "asc" },
        take: 5,
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
      prisma.resume.count({
        where: { userId },
      }),
    ]);

  const statusCounts: Record<string, number> = {
    WISHLIST: 0,
    APPLIED: 0,
    ASSESSMENT: 0,
    INTERVIEW: 0,
    HR_ROUND: 0,
    OFFER: 0,
    REJECTED: 0,
    WITHDRAWN: 0,
  };

  let applicationsThisMonth = 0;
  let submittedCount = 0;
  let respondedCount = 0;

  const recentMonthKeys = buildRecentMonths(6);
  const monthlyMap = new Map<string, number>(recentMonthKeys.map((k) => [k, 0]));

  for (const app of applications) {
    statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1;
    const effectiveDate = app.appliedDate ?? app.createdAt;

    if (effectiveDate >= startOfMonth) {
      applicationsThisMonth += 1;
    }

    if (app.status !== "WISHLIST") {
      submittedCount += 1;
      if (RESPONSE_STATUSES.has(app.status)) {
        respondedCount += 1;
      }
    }

    const key = monthKey(effectiveDate);
    if (monthlyMap.has(key)) {
      monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + 1);
    }
  }

  return {
    metrics: {
      totalApplications: applications.length,
      applicationsThisMonth,
      interviewsScheduled: upcomingInterviews.length,
      offersReceived: statusCounts.OFFER,
      rejectedApplications: statusCounts.REJECTED,
      responseRate: pct(respondedCount, submittedCount),
      submittedCount,
      resumeCount,
      unreadNotifications,
    },
    statusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    })),
    monthlyActivity: recentMonthKeys.map((k) => ({
      month: monthLabel(k),
      key: k,
      count: monthlyMap.get(k) ?? 0,
    })),
    recentApplications: applications.slice(0, 6),
    upcomingInterviews,
    upcomingReminders: pendingReminders,
  };
}

/**
 * Full analytics dataset calculated purely from live database records.
 */
export async function getAnalyticsData(userId: string) {
  const [applications, interviews] = await Promise.all([
    prisma.jobApplication.findMany({
      where: { userId },
      select: {
        id: true,
        jobTitle: true,
        status: true,
        source: true,
        workMode: true,
        appliedDate: true,
        createdAt: true,
        statusHistory: {
          select: { toStatus: true },
        },
      },
    }),
    prisma.interview.findMany({
      where: { userId },
      select: {
        id: true,
        applicationId: true,
        round: true,
        outcome: true,
        scheduledAt: true,
      },
    }),
  ]);

  const statusCounts: Record<string, number> = {
    WISHLIST: 0,
    APPLIED: 0,
    ASSESSMENT: 0,
    INTERVIEW: 0,
    HR_ROUND: 0,
    OFFER: 0,
    REJECTED: 0,
    WITHDRAWN: 0,
  };
  const sourceCounts = new Map<string, number>();
  const workModeCounts = new Map<string, number>();
  const roleCounts = new Map<string, number>();

  const recentMonthKeys = buildRecentMonths(12);
  const monthlyApps = new Map<string, number>(recentMonthKeys.map((k) => [k, 0]));
  const monthlyInterviews = new Map<string, number>(recentMonthKeys.map((k) => [k, 0]));

  const interviewedAppIds = new Set(interviews.map((i) => i.applicationId));

  let submittedCount = 0;
  let respondedCount = 0;
  let reachedInterviewCount = 0;
  let reachedOfferCount = 0;

  for (const app of applications) {
    statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1;
    sourceCounts.set(app.source, (sourceCounts.get(app.source) ?? 0) + 1);
    workModeCounts.set(app.workMode, (workModeCounts.get(app.workMode) ?? 0) + 1);

    const roleKey = app.jobTitle.trim();
    if (roleKey) {
      roleCounts.set(roleKey, (roleCounts.get(roleKey) ?? 0) + 1);
    }

    const effectiveDate = app.appliedDate ?? app.createdAt;
    const key = monthKey(effectiveDate);
    if (monthlyApps.has(key)) {
      monthlyApps.set(key, (monthlyApps.get(key) ?? 0) + 1);
    }

    const historyStatuses = new Set(app.statusHistory.map((h) => h.toStatus));
    const everResponded =
      RESPONSE_STATUSES.has(app.status) ||
      Array.from(historyStatuses).some((s) => RESPONSE_STATUSES.has(s)) ||
      interviewedAppIds.has(app.id);

    const everInterviewed =
      INTERVIEW_STAGE_STATUSES.has(app.status) ||
      Array.from(historyStatuses).some((s) => INTERVIEW_STAGE_STATUSES.has(s)) ||
      interviewedAppIds.has(app.id);

    const everOffered =
      app.status === "OFFER" || historyStatuses.has("OFFER");

    if (app.status !== "WISHLIST") {
      submittedCount += 1;
      if (everResponded) respondedCount += 1;
      if (everInterviewed) reachedInterviewCount += 1;
      if (everOffered) reachedOfferCount += 1;
    }
  }

  for (const interview of interviews) {
    const key = monthKey(interview.scheduledAt);
    if (monthlyInterviews.has(key)) {
      monthlyInterviews.set(key, (monthlyInterviews.get(key) ?? 0) + 1);
    }
  }

  const topRoles = Array.from(roleCounts.entries())
    .map(([role, count]) => ({ role, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    summary: {
      totalApplications: applications.length,
      submittedApplications: submittedCount,
      respondedApplications: respondedCount,
      reachedInterview: reachedInterviewCount,
      offersReceived: reachedOfferCount,
      totalInterviews: interviews.length,
      responseRate: pct(respondedCount, submittedCount),
      interviewConversionRate: pct(reachedInterviewCount, submittedCount),
      offerConversionRate: pct(reachedOfferCount, submittedCount),
      interviewToOfferRate: pct(reachedOfferCount, reachedInterviewCount),
    },
    byStatus: Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    })),
    byMonth: recentMonthKeys.map((k) => ({
      key: k,
      month: monthLabel(k),
      applications: monthlyApps.get(k) ?? 0,
      interviews: monthlyInterviews.get(k) ?? 0,
    })),
    bySource: Array.from(sourceCounts.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    byWorkMode: Array.from(workModeCounts.entries()).map(([workMode, count]) => ({
      workMode,
      count,
    })),
    byRole: topRoles,
    methodology: {
      responseRate:
        "Percentage of submitted (non-Wishlist) applications that ever reached Assessment, Interview, HR Round, Offer, Rejected, or have a logged interview.",
      interviewConversionRate:
        "Percentage of submitted applications that ever reached Interview, HR Round, Offer, or have a logged interview.",
      offerConversionRate:
        "Percentage of submitted applications that ever reached Offer status.",
      interviewToOfferRate:
        "Percentage of interviewed applications that reached Offer status.",
    },
  };
}
