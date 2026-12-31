import { z } from "zod";

export const reminderTypeEnum = z.enum([
  "FOLLOW_UP",
  "INTERVIEW_PREP",
  "DEADLINE",
  "GENERAL",
]);

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : v));

export const createReminderSchema = z.object({
  applicationId: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v === "" || v === undefined ? null : v))
    .refine((v) => !v || z.string().uuid().safeParse(v).success, {
      message: "Invalid application ID",
    }),
  title: z.string().trim().min(1, "Title is required").max(150),
  description: optionalString(2000),
  dueAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Please provide a valid due date and time",
  }),
  type: reminderTypeEnum.optional().default("FOLLOW_UP"),
});

export const updateReminderSchema = createReminderSchema.partial().extend({
  isCompleted: z.boolean().optional(),
});

export const updateResumeSchema = z.object({
  name: z.string().trim().min(1, "Resume name is required").max(120).optional(),
  isDefault: z.boolean().optional(),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must contain at least 8 characters")
    .max(128, "Password is too long"),
});

export const updatePreferencesSchema = z.object({
  emailRemindersEnabled: z.boolean().optional(),
  inAppRemindersEnabled: z.boolean().optional(),
  followUpDefaultDays: z.coerce.number().int().min(1).max(60).optional(),
  defaultWorkMode: z.enum(["ONSITE", "REMOTE", "HYBRID"]).nullable().optional(),
  weeklyGoal: z.coerce.number().int().min(1).max(200).optional(),
  targetRole: optionalString(120),
  timezone: z.string().trim().min(1).max(80).optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Please confirm your password to delete your account"),
});

export const aiTaskSchema = z.object({
  task: z.enum([
    "resume_analysis",
    "jd_analysis",
    "resume_match",
    "skill_gap",
    "resume_suggestions",
    "interview_questions",
    "interview_prep",
    "follow_up_message",
  ]),
  resumeText: z.string().trim().max(30000).optional(),
  jobDescription: z.string().trim().max(30000).optional(),
  companyName: z.string().trim().max(150).optional(),
  jobTitle: z.string().trim().max(150).optional(),
  recruiterName: z.string().trim().max(150).optional(),
  roundType: z.string().trim().max(100).optional(),
  extraContext: z.string().trim().max(3000).optional(),
});
