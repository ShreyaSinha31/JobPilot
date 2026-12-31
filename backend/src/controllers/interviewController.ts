import type { Request, Response } from "express";
import prisma from "../config/prisma.js";
import {
  createInterviewSchema,
  updateInterviewSchema,
} from "../validators/interviewValidators.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  return req.user.id;
}

export const listInterviews = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const scope = typeof req.query.scope === "string" ? req.query.scope : "all";
  const applicationId =
    typeof req.query.applicationId === "string" ? req.query.applicationId : undefined;

  const now = new Date();
  const where: Record<string, unknown> = { userId };

  if (applicationId) where.applicationId = applicationId;
  if (scope === "upcoming") {
    where.scheduledAt = { gte: now };
    where.outcome = { in: ["PENDING", "RESCHEDULED"] };
  } else if (scope === "past") {
    where.OR = [
      { scheduledAt: { lt: now } },
      { outcome: { in: ["PASSED", "FAILED", "CANCELLED"] } },
    ];
  }

  const interviews = await prisma.interview.findMany({
    where,
    include: {
      application: {
        select: { id: true, companyName: true, jobTitle: true, status: true },
      },
    },
    orderBy: { scheduledAt: scope === "past" ? "desc" : "asc" },
  });

  res.status(200).json({ success: true, interviews });
});

export const createInterview = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = createInterviewSchema.parse(req.body);

  const application = await prisma.jobApplication.findFirst({
    where: { id: data.applicationId, userId },
    select: { id: true, status: true },
  });

  if (!application) {
    throw new AppError("Job application not found", 404, "APPLICATION_NOT_FOUND");
  }

  const interview = await prisma.$transaction(async (tx) => {
    const created = await tx.interview.create({
      data: {
        userId,
        applicationId: data.applicationId,
        title: data.title,
        round: data.round,
        scheduledAt: new Date(data.scheduledAt),
        durationMinutes: data.durationMinutes,
        meetingUrl: data.meetingUrl ?? null,
        interviewerName: data.interviewerName ?? null,
        interviewerEmail: data.interviewerEmail ?? null,
        notes: data.notes ?? null,
        questionsAsked: data.questionsAsked ?? null,
        feedback: data.feedback ?? null,
        outcome: data.outcome,
      },
      include: {
        application: {
          select: { id: true, companyName: true, jobTitle: true, status: true },
        },
      },
    });

    // If still Wishlist/Applied/Assessment, automatically advance status to Interview
    if (["WISHLIST", "APPLIED", "ASSESSMENT"].includes(application.status)) {
      const nextStatus = data.round === "HR_FINAL" ? "HR_ROUND" : "INTERVIEW";
      await tx.jobApplication.update({
        where: { id: application.id },
        data: { status: nextStatus },
      });
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: application.id,
          fromStatus: application.status,
          toStatus: nextStatus,
          note: `Interview scheduled: ${data.title}`,
        },
      });
    }

    return created;
  });

  res.status(201).json({
    success: true,
    message: "Interview scheduled successfully",
    interview,
  });
});

export const updateInterview = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);
  const data = updateInterviewSchema.parse(req.body);

  const existing = await prisma.interview.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Interview not found", 404, "INTERVIEW_NOT_FOUND");
  }

  const interview = await prisma.interview.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.round !== undefined ? { round: data.round } : {}),
      ...(data.scheduledAt !== undefined
        ? { scheduledAt: new Date(data.scheduledAt) }
        : {}),
      ...(data.durationMinutes !== undefined
        ? { durationMinutes: data.durationMinutes }
        : {}),
      ...(data.meetingUrl !== undefined ? { meetingUrl: data.meetingUrl } : {}),
      ...(data.interviewerName !== undefined
        ? { interviewerName: data.interviewerName }
        : {}),
      ...(data.interviewerEmail !== undefined
        ? { interviewerEmail: data.interviewerEmail }
        : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(data.questionsAsked !== undefined
        ? { questionsAsked: data.questionsAsked }
        : {}),
      ...(data.feedback !== undefined ? { feedback: data.feedback } : {}),
      ...(data.outcome !== undefined ? { outcome: data.outcome } : {}),
    },
    include: {
      application: {
        select: { id: true, companyName: true, jobTitle: true, status: true },
      },
    },
  });

  res.status(200).json({
    success: true,
    message: "Interview updated successfully",
    interview,
  });
});

export const deleteInterview = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const existing = await prisma.interview.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Interview not found", 404, "INTERVIEW_NOT_FOUND");
  }

  await prisma.interview.delete({ where: { id } });

  res.status(200).json({
    success: true,
    message: "Interview deleted successfully",
  });
});
