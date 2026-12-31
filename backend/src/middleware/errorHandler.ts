import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import multer from "multer";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

interface PrismaKnownError {
  code?: string;
  meta?: { target?: string[] };
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const path = issue.path.join(".") || "body";
      if (!fieldErrors[path]) {
        fieldErrors[path] = issue.message;
      }
    }
    res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: err.issues[0]?.message || "Invalid request input",
      errors: fieldErrors,
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File is too large. Maximum allowed size is 5 MB."
        : "Invalid file upload.";
    res.status(400).json({
      success: false,
      code: "UPLOAD_ERROR",
      message,
    });
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as PrismaKnownError).code === "string"
  ) {
    const prismaErr = err as PrismaKnownError;
    if (prismaErr.code === "P2002") {
      res.status(409).json({
        success: false,
        code: "CONFLICT",
        message: "A record with this unique value already exists.",
      });
      return;
    }
    if (prismaErr.code === "P2025") {
      res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: "Requested record was not found.",
      });
      return;
    }
  }

  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      success: false,
      code: "INVALID_JSON",
      message: "Malformed JSON request body.",
    });
    return;
  }

  console.error("Unhandled API error:", env.isProduction ? (err as Error)?.message : err);

  res.status(500).json({
    success: false,
    code: "INTERNAL_ERROR",
    message: "An unexpected server error occurred.",
  });
}
