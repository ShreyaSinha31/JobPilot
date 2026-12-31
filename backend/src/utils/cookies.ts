import crypto from "crypto";
import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "jp_session";
export const CSRF_COOKIE_NAME = "jp_csrf";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function baseCookieOptions(): CookieOptions {
  const options: CookieOptions = {
    sameSite: env.cookieSameSite,
    secure: env.cookieSameSite === "none" ? true : env.cookieSecure,
    path: "/",
  };
  if (env.cookieDomain) {
    options.domain = env.cookieDomain;
  }
  return options;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    ...baseCookieOptions(),
    httpOnly: true,
  });
}

export function issueCsrfToken(res: Response): string {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    ...baseCookieOptions(),
    httpOnly: false, // Readable by frontend JS to echo in X-CSRF-Token header
    maxAge: SEVEN_DAYS_MS,
  });
  return token;
}

export function clearCsrfCookie(res: Response): void {
  res.clearCookie(CSRF_COOKIE_NAME, {
    ...baseCookieOptions(),
    httpOnly: false,
  });
}
