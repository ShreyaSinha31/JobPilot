import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import fs from "fs/promises";
import path from "path";
import prisma from "../config/prisma.js";
import { env } from "../config/env.js";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from "../validators/miscValidators.js";
import { clearCsrfCookie, clearSessionCookie } from "../utils/cookies.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  return req.user.id;
}

export const getSettings = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);

  const preferences = await prisma.userPreferences.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: {
      id: true,
      emailRemindersEnabled: true,
      inAppRemindersEnabled: true,
      followUpDefaultDays: true,
      defaultWorkMode: true,
      weeklyGoal: true,
      targetRole: true,
      timezone: true,
    },
  });

  res.status(200).json({
    success: true,
    user: req.user,
    preferences,
    emailDeliveryConfigured: false,
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = updateProfileSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id: userId },
    data: { name: data.name },
    select: { id: true, name: true, email: true, createdAt: true, updatedAt: true },
  });

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    user,
  });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = changePasswordSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  if (!user) {
    throw new AppError("Account not found", 404, "USER_NOT_FOUND");
  }

  const valid = await bcrypt.compare(data.currentPassword, user.password);
  if (!valid) {
    throw new AppError("Current password is incorrect", 400, "INVALID_CURRENT_PASSWORD");
  }

  const hashedPassword = await bcrypt.hash(data.newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });

  res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
});

export const updatePreferences = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = updatePreferencesSchema.parse(req.body);

  const preferences = await prisma.userPreferences.upsert({
    where: { userId },
    create: {
      userId,
      emailRemindersEnabled: data.emailRemindersEnabled ?? false,
      inAppRemindersEnabled: data.inAppRemindersEnabled ?? true,
      followUpDefaultDays: data.followUpDefaultDays ?? 7,
      defaultWorkMode: data.defaultWorkMode ?? null,
      weeklyGoal: data.weeklyGoal ?? 10,
      targetRole: data.targetRole ?? null,
      timezone: data.timezone ?? "UTC",
    },
    update: {
      ...(data.emailRemindersEnabled !== undefined
        ? { emailRemindersEnabled: data.emailRemindersEnabled }
        : {}),
      ...(data.inAppRemindersEnabled !== undefined
        ? { inAppRemindersEnabled: data.inAppRemindersEnabled }
        : {}),
      ...(data.followUpDefaultDays !== undefined
        ? { followUpDefaultDays: data.followUpDefaultDays }
        : {}),
      ...(data.defaultWorkMode !== undefined
        ? { defaultWorkMode: data.defaultWorkMode }
        : {}),
      ...(data.weeklyGoal !== undefined ? { weeklyGoal: data.weeklyGoal } : {}),
      ...(data.targetRole !== undefined ? { targetRole: data.targetRole } : {}),
      ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
    },
    select: {
      id: true,
      emailRemindersEnabled: true,
      inAppRemindersEnabled: true,
      followUpDefaultDays: true,
      defaultWorkMode: true,
      weeklyGoal: true,
      targetRole: true,
      timezone: true,
    },
  });

  res.status(200).json({
    success: true,
    message: "Preferences saved",
    preferences,
  });
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const { password } = deleteAccountSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, password: true },
  });

  if (!user) {
    throw new AppError("Account not found", 404, "USER_NOT_FOUND");
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new AppError("Password confirmation failed", 400, "INVALID_PASSWORD");
  }

  await prisma.user.delete({ where: { id: userId } });

  // Clean up user's private local resume directory if present
  const safeUserDir = userId.replace(/[^a-zA-Z0-9-]/g, "");
  const userStoragePath = path.resolve(process.cwd(), env.resumeStorageDir, safeUserDir);
  const baseStoragePath = path.resolve(process.cwd(), env.resumeStorageDir);
  if (userStoragePath.startsWith(baseStoragePath + path.sep)) {
    await fs.rm(userStoragePath, { recursive: true, force: true }).catch(() => {});
  }

  clearSessionCookie(res);
  clearCsrfCookie(res);

  res.status(200).json({
    success: true,
    message: "Your account and associated data have been permanently deleted.",
  });
});
