import { z } from "zod";

export const applicationStatusEnum = z.enum([
  "WISHLIST",
  "APPLIED",
  "ASSESSMENT",
  "INTERVIEW",
  "HR_ROUND",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
]);

export const jobTypeEnum = z.enum([
  "FULL_TIME",
  "PART_TIME",
  "INTERNSHIP",
  "CONTRACT",
  "FREELANCE",
]);

export const workModeEnum = z.enum(["ONSITE", "REMOTE", "HYBRID"]);

export const applicationSourceEnum = z.enum([
  "LINKEDIN",
  "NAUKRI",
  "INDEED",
  "WELLFOUND",
  "COMPANY_SITE",
  "REFERRAL",
  "OTHER",
]);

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
    { message: "URL must start with http:// or https://" }
  );

const optionalEmail = z
  .string()
  .trim()
  .max(255)
  .optional()
  .nullable()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Please enter a valid recruiter email",
  });

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === "" ? null : v));

const optionalDate = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v === "" || v === undefined ? null : v))
  .refine((v) => !v || !Number.isNaN(Date.parse(v)), {
    message: "Please provide a valid date",
  });

export const createApplicationSchema = z.object({
  companyName: z
    .string({ error: "Company name is required" })
    .trim()
    .min(1, "Company name is required")
    .max(150),
  jobTitle: z
    .string({ error: "Job title is required" })
    .trim()
    .min(1, "Job title is required")
    .max(150),
  jobDescription: optionalString(20000),
  location: optionalString(150),
  jobType: jobTypeEnum.optional().default("FULL_TIME"),
  workMode: workModeEnum.optional().default("REMOTE"),
  salaryRange: optionalString(100),
  jobUrl: optionalUrl,
  source: applicationSourceEnum.optional().default("COMPANY_SITE"),
  appliedDate: optionalDate,
  status: applicationStatusEnum.optional().default("APPLIED"),
  resumeId: optionalString(100),
  recruiterName: optionalString(150),
  recruiterEmail: optionalEmail,
  notes: optionalString(10000),
  statusNote: optionalString(500),
});

export const updateApplicationSchema = createApplicationSchema.partial();

export const updateStatusSchema = z.object({
  status: applicationStatusEnum,
  note: optionalString(500),
});

export const listApplicationsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: applicationStatusEnum.optional(),
  source: applicationSourceEnum.optional(),
  company: z.string().trim().max(150).optional(),
  workMode: workModeEnum.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  sortBy: z
    .enum(["createdAt", "updatedAt", "appliedDate", "companyName", "jobTitle", "status"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(20),
});
