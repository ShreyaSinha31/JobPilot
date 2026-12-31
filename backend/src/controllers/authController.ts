import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";
import { signupSchema, loginSchema } from "../validators/authValidators.js";
import { signSessionToken } from "../utils/jwt.js";
import {
  CSRF_COOKIE_NAME,
  clearCsrfCookie,
  clearSessionCookie,
  issueCsrfToken,
  setSessionCookie,
} from "../utils/cookies.js";
import { AppError, asyncHandler } from "../utils/errors.js";

// Precomputed valid bcrypt hash (cost 12) for constant-time login failure
// when an email does not exist, avoiding user enumeration via timing.
const DUMMY_PASSWORD_HASH =
  "$2b$12$CwTycUXWue0Thq9StjUM0uJ8u4o1q6/8x7QJvM1o5b8fQ3H9X1f9G";

export const getCsrf = asyncHandler(async (req: Request, res: Response) => {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfToken =
    typeof existing === "string" && existing.length >= 32
      ? existing
      : issueCsrfToken(res);

  res.status(200).json({
    success: true,
    csrfToken,
  });
});

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const data = signupSchema.parse(req.body);

  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError(
      "An account with this email already exists",
      409,
      "EMAIL_EXISTS"
    );
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });

  res.status(201).json({
    success: true,
    message: "Account created successfully!",
    user,
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({
    where: { email: data.email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const passwordMatches = await bcrypt.compare(
    data.password,
    user?.password ?? DUMMY_PASSWORD_HASH
  );

  if (!user || !passwordMatches) {
    throw new AppError(
      "Invalid email or password",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const token = signSessionToken(user.id, user.email);
  setSessionCookie(res, token);
  const csrfToken = issueCsrfToken(res);

  res.status(200).json({
    success: true,
    message: "Signed in successfully",
    csrfToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearSessionCookie(res);
  clearCsrfCookie(res);

  res.status(200).json({
    success: true,
    message: "Signed out successfully",
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("Authentication required", 401, "AUTH_REQUIRED");
  }

  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  const csrfToken =
    typeof existing === "string" && existing.length >= 32
      ? existing
      : issueCsrfToken(res);

  res.status(200).json({
    success: true,
    csrfToken,
    user: req.user,
  });
});
