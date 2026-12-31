import prisma from "../config/prisma.js";

/**
 * Generates real in-app notifications for upcoming due reminders and interviews
 * occurring within the next 24 hours, without creating duplicate alerts.
 * Note: External email delivery is not configured in V1; these are strictly in-app.
 */
export async function syncDueNotifications(userId: string): Promise<void> {
  const prefs = await prisma.userPreferences.findUnique({
    where: { userId },
    select: { inAppRemindersEnabled: true },
  });
  if (prefs && !prefs.inAppRemindersEnabled) {
    return;
  }

  const now = new Date();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [dueReminders, upcomingInterviews, existingToday] = await Promise.all([
    prisma.reminder.findMany({
      where: {
        userId,
        isCompleted: false,
        dueAt: { lte: next24h },
      },
      select: { id: true, title: true, dueAt: true, applicationId: true },
      take: 10,
    }),
    prisma.interview.findMany({
      where: {
        userId,
        outcome: { in: ["PENDING", "RESCHEDULED"] },
        scheduledAt: { gte: now, lte: next24h },
      },
      include: {
        application: { select: { companyName: true, jobTitle: true } },
      },
      take: 10,
    }),
    prisma.notification.findMany({
      where: {
        userId,
        createdAt: { gte: startOfToday },
      },
      select: { title: true, linkUrl: true },
    }),
  ]);

  const seen = new Set(existingToday.map((n) => `${n.title}|${n.linkUrl ?? ""}`));
  const toCreate: Array<{
    userId: string;
    title: string;
    message: string;
    type: string;
    linkUrl: string;
  }> = [];

  for (const r of dueReminders) {
    const isOverdue = r.dueAt < now;
    const title = isOverdue ? `Overdue reminder: ${r.title}` : `Reminder due soon: ${r.title}`;
    const linkUrl = r.applicationId ? `/applications/${r.applicationId}` : "/calendar";
    const key = `${title}|${linkUrl}`;
    if (!seen.has(key)) {
      seen.add(key);
      toCreate.push({
        userId,
        title,
        message: isOverdue
          ? `This in-app reminder was due ${r.dueAt.toLocaleDateString("en-US")}.`
          : `Scheduled for ${r.dueAt.toLocaleString("en-US")}.`,
        type: "REMINDER",
        linkUrl,
      });
    }
  }

  for (const i of upcomingInterviews) {
    const title = `Interview soon: ${i.application.companyName}`;
    const linkUrl = `/interview-prep`;
    const key = `${title}|${linkUrl}`;
    if (!seen.has(key)) {
      seen.add(key);
      toCreate.push({
        userId,
        title,
        message: `${i.title} (${i.application.jobTitle}) at ${i.scheduledAt.toLocaleString("en-US")}.`,
        type: "INTERVIEW",
        linkUrl,
      });
    }
  }

  if (toCreate.length > 0) {
    await prisma.notification.createMany({ data: toCreate });
  }
}
