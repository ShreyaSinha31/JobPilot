import type {
  ApplicationSource,
  ApplicationStatus,
  InterviewOutcome,
  InterviewRound,
  JobType,
  ReminderType,
  WorkMode,
} from "@/types";

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  "WISHLIST",
  "APPLIED",
  "ASSESSMENT",
  "INTERVIEW",
  "HR_ROUND",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
];

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    dot: string;
    chartColor: string;
  }
> = {
  WISHLIST: {
    label: "Wishlist",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    dot: "bg-slate-400",
    chartColor: "#94A3B8",
  },
  APPLIED: {
    label: "Applied",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    dot: "bg-sky-500",
    chartColor: "#4A7FA7",
  },
  ASSESSMENT: {
    label: "Assessment",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    dot: "bg-amber-500",
    chartColor: "#B7832F",
  },
  INTERVIEW: {
    label: "Interview",
    bg: "bg-[#E8EFED]",
    text: "text-[#2B524C]",
    border: "border-[#C2D6D1]",
    dot: "bg-[#3F6F68]",
    chartColor: "#3F6F68",
  },
  HR_ROUND: {
    label: "HR Round",
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    dot: "bg-indigo-500",
    chartColor: "#5C6B9E",
  },
  OFFER: {
    label: "Offer",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
    dot: "bg-emerald-600",
    chartColor: "#2F7D57",
  },
  REJECTED: {
    label: "Rejected",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    dot: "bg-red-500",
    chartColor: "#B55252",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    border: "border-zinc-200",
    dot: "bg-zinc-400",
    chartColor: "#8793A3",
  },
};

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  INTERNSHIP: "Internship",
  CONTRACT: "Contract",
  FREELANCE: "Freelance",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
};

export const SOURCE_LABELS: Record<ApplicationSource, string> = {
  LINKEDIN: "LinkedIn",
  NAUKRI: "Naukri",
  INDEED: "Indeed",
  WELLFOUND: "Wellfound",
  COMPANY_SITE: "Company Website",
  REFERRAL: "Referral",
  OTHER: "Other",
};

export const INTERVIEW_ROUND_LABELS: Record<InterviewRound, string> = {
  PHONE_SCREEN: "Phone Screen",
  TECHNICAL: "Technical",
  SYSTEM_DESIGN: "System Design",
  ASSIGNMENT: "Assignment Review",
  BEHAVIORAL: "Behavioral",
  HIRING_MANAGER: "Hiring Manager",
  HR_FINAL: "HR / Final",
  OTHER: "Other",
};

export const INTERVIEW_OUTCOME_META: Record<
  InterviewOutcome,
  { label: string; bg: string; text: string; border: string }
> = {
  PENDING: {
    label: "Scheduled",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  },
  PASSED: {
    label: "Passed",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
  },
  FAILED: {
    label: "Not Selected",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  },
  CANCELLED: {
    label: "Cancelled",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    border: "border-zinc-200",
  },
  RESCHEDULED: {
    label: "Rescheduled",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
  },
};

export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  FOLLOW_UP: "Recruiter Follow-up",
  INTERVIEW_PREP: "Interview Prep",
  DEADLINE: "Deadline",
  GENERAL: "General",
};
