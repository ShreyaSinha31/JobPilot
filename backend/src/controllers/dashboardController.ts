import type { Request, Response } from "express";
import { getAnalyticsData, getDashboardData } from "../services/analyticsService.js";
import { syncDueNotifications } from "../services/notificationService.js";
import { AppError, asyncHandler } from "../utils/errors.js";

function getUserId(req: Request): string {
  if (!req.user) throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  return req.user.id;
}

export const dashboard = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  await syncDueNotifications(userId);
  const data = await getDashboardData(userId);
  res.status(200).json({ success: true, ...data });
});

export const analytics = asyncHandler(async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const data = await getAnalyticsData(userId);
  res.status(200).json({ success: true, ...data });
});
