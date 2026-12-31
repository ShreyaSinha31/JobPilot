import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { SESSION_COOKIE_NAME, clearSessionCookie } from "../utils/cookies.js";
import { verifySessionToken } from "../utils/jwt.js";
import { AppError } from "../utils/errors.js";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];

    if (!token || typeof token !== "string") {
      throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
    }

    let payload;
    try {
      payload = verifySessionToken(token);
    } catch (err) {
      clearSessionCookie(res);
      if (err instanceof jwt.TokenExpiredError) {
        throw new AppError("Your session has expired. Please sign in again.", 401, "TOKEN_EXPIRED");
      }
      throw new AppError("Invalid authentication session. Please sign in again.", 401, "TOKEN_INVALID");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      clearSessionCookie(res);
      throw new AppError("Authentication session is no longer valid.", 401, "USER_NOT_FOUND");
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
