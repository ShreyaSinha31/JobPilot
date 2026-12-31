import { z } from "zod";

export const interviewRoundEnum = z.enum([
  "PHONE_SCREEN",
  "TECHNICAL",
  "SYSTEM_DESIGN",
  "ASSIGNMENT",
  "BEHAVIORAL",
  "HIRING_MANAGER",
  "HR_FINAL",
  "OTHER",
]);

export const interviewOutcomeEnum = z.enum([
  "PENDING",
  "PASSED",
  "FAILED",
  "CANCELLED",
  "RESCHEDULED",
]);

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : v));

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .optional()
  .nullable()
  .transform((v) => (v === "" ? null : v))
  .refine(
    (v) => {
      if (!v) return true;
      try {
        const parsed = new URL(v);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Meeting URL must start with http:// or https://" }
  );

const optionalEmail = z
  .string()
  .trim()
  .max(255)
  .optional()
  .nullable()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Please enter a valid interviewer email",
  });

export const createInterviewSchema = z.object({
  applicationId: z.string().uuid("Valid application ID is required"),
  title: z.string().trim().min(1, "Title is required").max(150),
  round: interviewRoundEnum.optional().default("TECHNICAL"),
  scheduledAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Valid interview date and time is required",
    }),
  durationMinutes: z.coerce.number().int().min(10).max(480).optional().default(60),
  meetingUrl: optionalUrl,
  interviewerName: optionalString(150),
  interviewerEmail: optionalEmail,
  notes: optionalString(10000),
  questionsAsked: optionalString(10000),
  feedback: optionalString(10000),
  outcome: interviewOutcomeEnum.optional().default("PENDING"),
});

export const updateInterviewSchema = createInterviewSchema
  .omit({ applicationId: true })
  .partial();
