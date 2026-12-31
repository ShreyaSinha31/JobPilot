import type { Request, Response } from "express";
import prisma from "../config/prisma.js";
import {
  createReminderSchema,
  updateReminderSchema,
} from "../validators/miscValidators.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  return req.user.id;
}

export const listReminders = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const includeCompleted = req.query.includeCompleted !== "false";

  const reminders = await prisma.reminder.findMany({
    where: {
      userId,
      ...(includeCompleted ? {} : { isCompleted: false }),
    },
    include: {
      application: {
        select: { id: true, companyName: true, jobTitle: true },
      },
    },
    orderBy: [{ isCompleted: "asc" }, { dueAt: "asc" }],
  });

  res.status(200).json({ success: true, reminders });
});

export const createReminder = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = createReminderSchema.parse(req.body);

  if (data.applicationId) {
    const app = await prisma.jobApplication.findFirst({
      where: { id: data.applicationId, userId },
      select: { id: true },
    });
    if (!app) {
      throw new AppError("Linked job application not found", 404, "APPLICATION_NOT_FOUND");
    }
  }

  const reminder = await prisma.reminder.create({
    data: {
      userId,
      applicationId: data.applicationId ?? null,
      title: data.title,
      description: data.description ?? null,
      dueAt: new Date(data.dueAt),
      type: data.type,
    },
    include: {
      application: {
        select: { id: true, companyName: true, jobTitle: true },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: "In-app reminder created",
    reminder,
  });
});

export const updateReminder = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);
  const data = updateReminderSchema.parse(req.body);

  const existing = await prisma.reminder.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Reminder not found", 404, "REMINDER_NOT_FOUND");
  }

  if (data.applicationId) {
    const app = await prisma.jobApplication.findFirst({
      where: { id: data.applicationId, userId },
      select: { id: true },
    });
    if (!app) {
      throw new AppError("Linked job application not found", 404, "APPLICATION_NOT_FOUND");
    }
  }

  const reminder = await prisma.reminder.update({
    where: { id },
    data: {
      ...(data.applicationId !== undefined ? { applicationId: data.applicationId } : {}),
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.dueAt !== undefined ? { dueAt: new Date(data.dueAt) } : {}),
      ...(data.type !== undefined ? { type: data.type } : {}),
      ...(data.isCompleted !== undefined
        ? {
            isCompleted: data.isCompleted,
            completedAt: data.isCompleted ? new Date() : null,
          }
        : {}),
    },
    include: {
      application: {
        select: { id: true, companyName: true, jobTitle: true },
      },
    },
  });

  res.status(200).json({
    success: true,
    message: "Reminder updated",
    reminder,
  });
});

export const deleteReminder = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const existing = await prisma.reminder.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Reminder not found", 404, "REMINDER_NOT_FOUND");
  }

  await prisma.reminder.delete({ where: { id } });

  res.status(200).json({
    success: true,
    message: "Reminder deleted",
  });
});

export const getCalendarEvents = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);

  const [interviews, reminders, applications] = await Promise.all([
    prisma.interview.findMany({
      where: { userId },
      include: {
        application: {
          select: { id: true, companyName: true, jobTitle: true },
        },
      },
      orderBy: { scheduledAt: "asc" },
    }),
    prisma.reminder.findMany({
      where: { userId },
      include: {
        application: {
          select: { id: true, companyName: true, jobTitle: true },
        },
      },
      orderBy: { dueAt: "asc" },
    }),
    prisma.jobApplication.findMany({
      where: { userId, appliedDate: { not: null } },
      select: {
        id: true,
        companyName: true,
        jobTitle: true,
        appliedDate: true,
        status: true,
      },
      orderBy: { appliedDate: "desc" },
    }),
  ]);

  const events = [
    ...interviews.map((i) => ({
      id: `interview-${i.id}`,
      kind: "INTERVIEW" as const,
      date: i.scheduledAt.toISOString(),
      title: `${i.application.companyName} — ${i.title}`,
      subtitle: i.application.jobTitle,
      applicationId: i.applicationId,
      outcome: i.outcome,
    })),
    ...reminders.map((r) => ({
      id: `reminder-${r.id}`,
      kind: "REMINDER" as const,
      date: r.dueAt.toISOString(),
      title: r.title,
      subtitle: r.application ? r.application.companyName : r.type,
      applicationId: r.applicationId,
      isCompleted: r.isCompleted,
    })),
    ...applications.map((a) => ({
      id: `applied-${a.id}`,
      kind: "APPLICATION" as const,
      date: a.appliedDate!.toISOString(),
      title: `Applied: ${a.companyName}`,
      subtitle: a.jobTitle,
      applicationId: a.id,
      status: a.status,
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  res.status(200).json({
    success: true,
    events,
    deliveryNote:
      "Reminders are delivered as in-app notifications. External email delivery is not configured in this environment.",
  });
});
