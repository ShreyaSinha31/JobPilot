import type { Request, Response } from "express";
import prisma from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
  updateStatusSchema,
} from "../validators/applicationValidators.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  }
  return req.user.id;
}

async function verifyResumeOwnership(userId: string, resumeId: string | null | undefined) {
  if (!resumeId) return;
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
    select: { id: true },
  });
  if (!resume) {
    throw new AppError("Selected resume was not found", 404, "RESUME_NOT_FOUND");
  }
}

export const listApplications = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const query = listApplicationsQuerySchema.parse(req.query);

  const where: Prisma.JobApplicationWhereInput = { userId };

  if (query.status) where.status = query.status;
  if (query.source) where.source = query.source;
  if (query.workMode) where.workMode = query.workMode;
  if (query.company) {
    where.companyName = { contains: query.company, mode: "insensitive" };
  }
  if (query.search) {
    where.OR = [
      { companyName: { contains: query.search, mode: "insensitive" } },
      { jobTitle: { contains: query.search, mode: "insensitive" } },
      { location: { contains: query.search, mode: "insensitive" } },
      { recruiterName: { contains: query.search, mode: "insensitive" } },
      { notes: { contains: query.search, mode: "insensitive" } },
    ];
  }
  if (query.dateFrom || query.dateTo) {
    const appliedDateFilter: Prisma.DateTimeNullableFilter = {};
    if (query.dateFrom && !Number.isNaN(Date.parse(query.dateFrom))) {
      appliedDateFilter.gte = new Date(query.dateFrom);
    }
    if (query.dateTo && !Number.isNaN(Date.parse(query.dateTo))) {
      const end = new Date(query.dateTo);
      end.setUTCHours(23, 59, 59, 999);
      appliedDateFilter.lte = end;
    }
    where.appliedDate = appliedDateFilter;
  }

  const skip = (query.page - 1) * query.limit;

  const [applications, total] = await Promise.all([
    prisma.jobApplication.findMany({
      where,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take: query.limit,
      include: {
        resume: {
          select: { id: true, name: true, version: true, originalFilename: true },
        },
        _count: {
          select: { interviews: true, reminders: true },
        },
      },
    }),
    prisma.jobApplication.count({ where }),
  ]);

  res.status(200).json({
    success: true,
    applications,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  });
});

export const getApplicationById = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const application = await prisma.jobApplication.findFirst({
    where: { id, userId },
    include: {
      resume: {
        select: { id: true, name: true, version: true, originalFilename: true },
      },
      statusHistory: {
        orderBy: { changedAt: "desc" },
      },
      interviews: {
        orderBy: { scheduledAt: "asc" },
      },
      reminders: {
        orderBy: { dueAt: "asc" },
      },
    },
  });

  if (!application) {
    throw new AppError("Job application not found", 404, "APPLICATION_NOT_FOUND");
  }

  res.status(200).json({
    success: true,
    application,
  });
});

export const createApplication = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = createApplicationSchema.parse(req.body);

  await verifyResumeOwnership(userId, data.resumeId);

  const appliedDateValue =
    data.appliedDate !== null && data.appliedDate !== undefined
      ? new Date(data.appliedDate)
      : data.status !== "WISHLIST"
      ? new Date()
      : null;

  const application = await prisma.$transaction(async (tx) => {
    const created = await tx.jobApplication.create({
      data: {
        userId,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobDescription: data.jobDescription ?? null,
        location: data.location ?? null,
        jobType: data.jobType,
        workMode: data.workMode,
        salaryRange: data.salaryRange ?? null,
        jobUrl: data.jobUrl ?? null,
        source: data.source,
        appliedDate: appliedDateValue,
        status: data.status,
        resumeId: data.resumeId ?? null,
        recruiterName: data.recruiterName ?? null,
        recruiterEmail: data.recruiterEmail ?? null,
        notes: data.notes ?? null,
      },
      include: {
        resume: {
          select: { id: true, name: true, version: true, originalFilename: true },
        },
        _count: {
          select: { interviews: true, reminders: true },
        },
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: created.id,
        fromStatus: null,
        toStatus: created.status,
        note: data.statusNote ?? "Application created",
      },
    });

    return created;
  });

  res.status(201).json({
    success: true,
    message: "Application added successfully",
    application,
  });
});

export const updateApplication = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);
  const data = updateApplicationSchema.parse(req.body);

  const existing = await prisma.jobApplication.findFirst({
    where: { id, userId },
    select: { id: true, status: true, appliedDate: true },
  });

  if (!existing) {
    throw new AppError("Job application not found", 404, "APPLICATION_NOT_FOUND");
  }

  if (data.resumeId !== undefined) {
    await verifyResumeOwnership(userId, data.resumeId);
  }

  const updateData: Prisma.JobApplicationUncheckedUpdateInput = {};
  if (data.companyName !== undefined) updateData.companyName = data.companyName;
  if (data.jobTitle !== undefined) updateData.jobTitle = data.jobTitle;
  if (data.jobDescription !== undefined) updateData.jobDescription = data.jobDescription;
  if (data.location !== undefined) updateData.location = data.location;
  if (data.jobType !== undefined) updateData.jobType = data.jobType;
  if (data.workMode !== undefined) updateData.workMode = data.workMode;
  if (data.salaryRange !== undefined) updateData.salaryRange = data.salaryRange;
  if (data.jobUrl !== undefined) updateData.jobUrl = data.jobUrl;
  if (data.source !== undefined) updateData.source = data.source;
  if (data.resumeId !== undefined) updateData.resumeId = data.resumeId;
  if (data.recruiterName !== undefined) updateData.recruiterName = data.recruiterName;
  if (data.recruiterEmail !== undefined) updateData.recruiterEmail = data.recruiterEmail;
  if (data.notes !== undefined) updateData.notes = data.notes;
  if (data.status !== undefined) updateData.status = data.status;

  if (data.appliedDate !== undefined) {
    updateData.appliedDate = data.appliedDate ? new Date(data.appliedDate) : null;
  } else if (
    data.status &&
    data.status !== "WISHLIST" &&
    existing.status === "WISHLIST" &&
    !existing.appliedDate
  ) {
    updateData.appliedDate = new Date();
  }

  const updated = await prisma.$transaction(async (tx) => {
    const app = await tx.jobApplication.update({
      where: { id },
      data: updateData,
      include: {
        resume: {
          select: { id: true, name: true, version: true, originalFilename: true },
        },
        statusHistory: { orderBy: { changedAt: "desc" } },
        _count: { select: { interviews: true, reminders: true } },
      },
    });

    if (data.status && data.status !== existing.status) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: id,
          fromStatus: existing.status,
          toStatus: data.status,
          note: data.statusNote ?? null,
        },
      });
    }

    return app;
  });

  res.status(200).json({
    success: true,
    message: "Application updated successfully",
    application: updated,
  });
});

export const updateApplicationStatus = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);
  const { status, note } = updateStatusSchema.parse(req.body);

  const existing = await prisma.jobApplication.findFirst({
    where: { id, userId },
    select: { id: true, status: true, appliedDate: true },
  });

  if (!existing) {
    throw new AppError("Job application not found", 404, "APPLICATION_NOT_FOUND");
  }

  if (existing.status === status) {
    const current = await prisma.jobApplication.findFirst({
      where: { id, userId },
      include: {
        resume: { select: { id: true, name: true, version: true, originalFilename: true } },
        _count: { select: { interviews: true, reminders: true } },
      },
    });
    res.status(200).json({
      success: true,
      message: "Status unchanged",
      application: current,
    });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const shouldSetAppliedDate =
      status !== "WISHLIST" && existing.status === "WISHLIST" && !existing.appliedDate;

    const app = await tx.jobApplication.update({
      where: { id },
      data: {
        status,
        ...(shouldSetAppliedDate ? { appliedDate: new Date() } : {}),
      },
      include: {
        resume: { select: { id: true, name: true, version: true, originalFilename: true } },
        _count: { select: { interviews: true, reminders: true } },
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: id,
        fromStatus: existing.status,
        toStatus: status,
        note: note ?? null,
      },
    });

    return app;
  });

  res.status(200).json({
    success: true,
    message: "Application status updated",
    application: updated,
  });
});

export const deleteApplication = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const existing = await prisma.jobApplication.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Job application not found", 404, "APPLICATION_NOT_FOUND");
  }

  await prisma.jobApplication.delete({ where: { id } });

  res.status(200).json({
    success: true,
    message: "Application deleted successfully",
  });
});
