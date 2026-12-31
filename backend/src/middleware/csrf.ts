import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from "../utils/cookies.js";
import { AppError } from "../utils/errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const CSRF_EXEMPT_PATHS = new Set(["/api/auth/login", "/api/auth/signup"]);

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function csrfProtection(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Always enforce Origin allowlist when an Origin header is supplied by a browser
  const origin = req.headers.origin;
  if (origin) {
    const normalizedOrigin = origin.replace(/\/+$/, "");
    if (!env.frontendOrigins.includes(normalizedOrigin)) {
      return next(new AppError("Request origin not allowed", 403, "INVALID_ORIGIN"));
    }
  }

  const fullPath = req.originalUrl.split("?")[0];
  if (CSRF_EXEMPT_PATHS.has(fullPath)) {
    return next();
  }

  // Only enforce double-submit CSRF token when an authenticated session cookie is present
  const hasSessionCookie = Boolean(req.cookies?.[SESSION_COOKIE_NAME]);
  if (!hasSessionCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers["x-csrf-token"];

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    !cookieToken ||
    !safeCompare(cookieToken, headerToken)
  ) {
    return next(
      new AppError(
        "Invalid or missing CSRF token. Please refresh the page and try again.",
        403,
        "CSRF_INVALID"
      )
    );
  }

  return next();
}
