export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt?: string;
}

export type ApplicationStatus =
  | "WISHLIST"
  | "APPLIED"
  | "ASSESSMENT"
  | "INTERVIEW"
  | "HR_ROUND"
  | "OFFER"
  | "REJECTED"
  | "WITHDRAWN";

export type JobType =
  | "FULL_TIME"
  | "PART_TIME"
  | "INTERNSHIP"
  | "CONTRACT"
  | "FREELANCE";

export type WorkMode = "ONSITE" | "REMOTE" | "HYBRID";

export type ApplicationSource =
  | "LINKEDIN"
  | "NAUKRI"
  | "INDEED"
  | "WELLFOUND"
  | "COMPANY_SITE"
  | "REFERRAL"
  | "OTHER";

export type InterviewRound =
  | "PHONE_SCREEN"
  | "TECHNICAL"
  | "SYSTEM_DESIGN"
  | "ASSIGNMENT"
  | "BEHAVIORAL"
  | "HIRING_MANAGER"
  | "HR_FINAL"
  | "OTHER";

export type InterviewOutcome =
  | "PENDING"
  | "PASSED"
  | "FAILED"
  | "CANCELLED"
  | "RESCHEDULED";

export type ReminderType =
  | "FOLLOW_UP"
  | "INTERVIEW_PREP"
  | "DEADLINE"
  | "GENERAL";

export interface ResumeSummary {
  id: string;
  name: string;
  originalFilename: string;
  version: number;
  versionGroupId: string;
  fileSizeBytes: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { applications: number };
}

export interface StatusHistoryItem {
  id: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string | null;
  changedAt: string;
}

export interface InterviewItem {
  id: string;
  applicationId: string;
  title: string;
  round: InterviewRound;
  scheduledAt: string;
  durationMinutes: number;
  meetingUrl: string | null;
  interviewerName: string | null;
  interviewerEmail: string | null;
  notes: string | null;
  questionsAsked: string | null;
  feedback: string | null;
  outcome: InterviewOutcome;
  createdAt: string;
  updatedAt: string;
  application?: {
    id: string;
    companyName: string;
    jobTitle: string;
    status: ApplicationStatus;
  };
}

export interface ReminderItem {
  id: string;
  applicationId: string | null;
  title: string;
  description: string | null;
  dueAt: string;
  type: ReminderType;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  application?: {
    id: string;
    companyName: string;
    jobTitle: string;
  } | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  linkUrl: string | null;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  userId: string;
  companyName: string;
  jobTitle: string;
  jobDescription: string | null;
  location: string | null;
  jobType: JobType;
  workMode: WorkMode;
  salaryRange: string | null;
  jobUrl: string | null;
  source: ApplicationSource;
  appliedDate: string | null;
  status: ApplicationStatus;
  resumeId: string | null;
  recruiterName: string | null;
  recruiterEmail: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  resume?: {
    id: string;
    name: string;
    version: number;
    originalFilename: string;
  } | null;
  _count?: {
    interviews: number;
    reminders: number;
  };
  statusHistory?: StatusHistoryItem[];
  interviews?: InterviewItem[];
  reminders?: ReminderItem[];
}

export interface UserPreferences {
  id: string;
  emailRemindersEnabled: boolean;
  inAppRemindersEnabled: boolean;
  followUpDefaultDays: number;
  defaultWorkMode: WorkMode | null;
  weeklyGoal: number;
  targetRole: string | null;
  timezone: string;
}

export interface ApiErrorResponse {
  success: false;
  code?: string;
  message: string;
  errors?: Record<string, string>;
}
