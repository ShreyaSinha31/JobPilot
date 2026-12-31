import type { Request, Response } from "express";
import prisma from "../config/prisma.js";
import { syncDueNotifications } from "../services/notificationService.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  return req.user.id;
}

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);

  // Sync due in-app reminders and upcoming interviews when user opens/polls notifications
  await syncDueNotifications(userId);

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  res.status(200).json({
    success: true,
    notifications,
    unreadCount,
  });
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const existing = await prisma.notification.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
  }

  await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });

  res.status(200).json({ success: true, message: "Marked as read" });
});

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);

  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });

  res.status(200).json({ success: true, message: "All notifications marked as read" });
});

export const deleteNotification = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const id = String(req.params.id);

  const existing = await prisma.notification.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
  }

  await prisma.notification.delete({ where: { id } });

  res.status(200).json({ success: true, message: "Notification removed" });
});
