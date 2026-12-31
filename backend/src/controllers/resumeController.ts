import type { Request, Response } from "express";
import crypto from "crypto";
import path from "path";
import prisma from "../config/prisma.js";
import { storageService, validatePdfBuffer } from "../services/storageService.js";
import { updateResumeSchema } from "../validators/miscValidators.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  return req.user.id;
}

const resumeSelect = {
  id: true,
  name: true,
  originalFilename: true,
  version: true,
  versionGroupId: true,
  fileSizeBytes: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { applications: true },
  },
} as const;

export const listResumes = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const resumes = await prisma.resume.findMany({
    where: { userId },
    select: resumeSelect,
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  res.status(200).json({ success: true, resumes });
});

export const uploadResume = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const file = req.file;

  if (!file) {
    throw new AppError("Please select a PDF file to upload.", 400, "MISSING_FILE");
  }

  const safeOriginalName = path.basename(file.originalname).slice(0, 200);
  validatePdfBuffer(file.buffer, file.mimetype, safeOriginalName);

  const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const name = rawName || safeOriginalName.replace(/\.pdf$/i, "");
  const isDefaultRequested =
    req.body?.isDefault === "true" || req.body?.isDefault === true;
  const requestedGroupId =
    typeof req.body?.versionGroupId === "string" && req.body.versionGroupId.trim()
      ? req.body.versionGroupId.trim()
      : null;

  let versionGroupId: string = crypto.randomUUID();
  let version = 1;

  if (requestedGroupId) {
    const existingGroup = await prisma.resume.findFirst({
      where: { userId, versionGroupId: requestedGroupId },
      orderBy: { version: "desc" },
      select: { versionGroupId: true, version: true },
    });
    if (!existingGroup) {
      throw new AppError("Target resume version group not found.", 404, "RESUME_GROUP_NOT_FOUND");
    }
    versionGroupId = existingGroup.versionGroupId;
    version = existingGroup.version + 1;
  }

  const storageKey = await storageService.save(file.buffer, userId);

  try {
    const existingCount = await prisma.resume.count({ where: { userId } });
    const shouldBeDefault = isDefaultRequested || existingCount === 0;

    const resume = await prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.resume.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.resume.create({
        data: {
          userId,
          name: name.slice(0, 120),
          originalFilename: safeOriginalName,
          storageKey,
          mimeType: "application/pdf",
          fileSizeBytes: file.buffer.length,
          version,
          versionGroupId,
          isDefault: shouldBeDefault,
        },
        select: resumeSelect,
      });
    });

    res.status(201).json({
      success: true,
      message: version > 1 ? `Uploaded version ${version}` : "Resume uploaded successfully",
      resume,
    });
  } catch (err) {
    await storageService.delete(storageKey).catch(() => {});
    throw err;
  }
});

export const updateResume = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);
  const data = updateResumeSchema.parse(req.body);

  const existing = await prisma.resume.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Resume not found", 404, "RESUME_NOT_FOUND");
  }

  const resume = await prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.resume.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.resume.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
      },
      select: resumeSelect,
    });
  });

  res.status(200).json({
    success: true,
    message: "Resume updated successfully",
    resume,
  });
});

export const downloadResume = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);
  const inline = req.query.preview === "true";

  const resume = await prisma.resume.findFirst({
    where: { id, userId },
    select: {
      storageKey: true,
      originalFilename: true,
      name: true,
    },
  });

  if (!resume) {
    throw new AppError("Resume not found", 404, "RESUME_NOT_FOUND");
  }

  const buffer = await storageService.read(resume.storageKey);
  const safeDownloadName = `${resume.name || resume.originalFilename}`
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .replace(/\.pdf$/i, "") + ".pdf";

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Disposition",
    `${inline ? "inline" : "attachment"}; filename="${safeDownloadName}"`
  );
  res.send(buffer);
});

export const deleteResume = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const existing = await prisma.resume.findFirst({
    where: { id, userId },
    select: { id: true, storageKey: true, isDefault: true },
  });

  if (!existing) {
    throw new AppError("Resume not found", 404, "RESUME_NOT_FOUND");
  }

  await prisma.resume.delete({ where: { id } });
  await storageService.delete(existing.storageKey).catch(() => {});

  if (existing.isDefault) {
    const nextResume = await prisma.resume.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (nextResume) {
      await prisma.resume.update({
        where: { id: nextResume.id },
        data: { isDefault: true },
      });
    }
  }

  res.status(200).json({
    success: true,
    message: "Resume deleted successfully",
  });
});
