"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { apiRequest, ApiError } from "@/lib/api";
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  JOB_TYPE_LABELS,
  SOURCE_LABELS,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { toDateInputValue } from "@/lib/formatters";
import type { JobApplication, ResumeSummary } from "@/types";

const applicationFormSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(150),
  jobTitle: z.string().trim().min(1, "Job title is required").max(150),
  location: z.string().trim().max(150).optional(),
  jobType: z.enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"]),
  workMode: z.enum(["REMOTE", "HYBRID", "ONSITE"]),
  salaryRange: z.string().trim().max(100).optional(),
  jobUrl: z.string().trim().max(2048).optional(),
  source: z.enum([
    "LINKEDIN",
    "NAUKRI",
    "INDEED",
    "WELLFOUND",
    "COMPANY_SITE",
    "REFERRAL",
    "OTHER",
  ]),
  appliedDate: z.string().optional(),
  status: z.enum([
    "WISHLIST",
    "APPLIED",
    "ASSESSMENT",
    "INTERVIEW",
    "HR_ROUND",
    "OFFER",
    "REJECTED",
    "WITHDRAWN",
  ]),
  resumeId: z.string().optional(),
  recruiterName: z.string().trim().max(150).optional(),
  recruiterEmail: z.string().trim().max(255).optional(),
  jobDescription: z.string().max(20000).optional(),
  notes: z.string().max(10000).optional(),
});

type ApplicationFormValues = z.infer<typeof applicationFormSchema>;

interface ApplicationFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (app: JobApplication) => void;
  initialData?: JobApplication | null;
}

const inputClass =
  "w-full px-3 py-2 text-sm rounded-lg border border-[#DCE3EB] bg-white text-[#172B4D] placeholder:text-[#8793A3] outline-none focus:border-[#3F6F68] focus:ring-2 focus:ring-[#3F6F68]/15 transition";
const labelClass = "block text-xs font-medium text-[#526174] mb-1";

export default function ApplicationFormModal({
  open,
  onClose,
  onSaved,
  initialData,
}: ApplicationFormModalProps) {
  const [resumes, setResumes] = useState<ResumeSummary[]>([]);
  const [error, setError] = useState("");
  const isEditing = Boolean(initialData);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      companyName: "",
      jobTitle: "",
      location: "",
      jobType: "FULL_TIME",
      workMode: "REMOTE",
      salaryRange: "",
      jobUrl: "",
      source: "LINKEDIN",
      appliedDate: new Date().toISOString().slice(0, 10),
      status: "APPLIED",
      resumeId: "",
      recruiterName: "",
      recruiterEmail: "",
      jobDescription: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      companyName: initialData?.companyName ?? "",
      jobTitle: initialData?.jobTitle ?? "",
      location: initialData?.location ?? "",
      jobType: initialData?.jobType ?? "FULL_TIME",
      workMode: initialData?.workMode ?? "REMOTE",
      salaryRange: initialData?.salaryRange ?? "",
      jobUrl: initialData?.jobUrl ?? "",
      source: initialData?.source ?? "LINKEDIN",
      appliedDate: initialData
        ? toDateInputValue(initialData.appliedDate)
        : new Date().toISOString().slice(0, 10),
      status: initialData?.status ?? "APPLIED",
      resumeId: initialData?.resumeId ?? "",
      recruiterName: initialData?.recruiterName ?? "",
      recruiterEmail: initialData?.recruiterEmail ?? "",
      jobDescription: initialData?.jobDescription ?? "",
      notes: initialData?.notes ?? "",
    });

    let active = true;
    apiRequest<{ success: boolean; resumes: ResumeSummary[] }>("/api/resumes")
      .then((res) => {
        if (active) setResumes(res.resumes);
      })
      .catch(() => {
        if (active) setResumes([]);
      });
    return () => {
      active = false;
    };
  }, [open, initialData, reset]);

  const onSubmit = async (values: ApplicationFormValues) => {
    setError("");
    const payload = {
      ...values,
      resumeId: values.resumeId || null,
      appliedDate: values.appliedDate || null,
    };

    try {
      const response = isEditing
        ? await apiRequest<{ success: boolean; application: JobApplication }>(
            `/api/applications/${initialData!.id}`,
            { method: "PATCH", body: payload }
          )
        : await apiRequest<{ success: boolean; application: JobApplication }>(
            "/api/applications",
            { method: "POST", body: payload }
          );

      onSaved(response.application);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to save application. Please try again.");
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit application" : "Add job application"}
      description={
        isEditing
          ? "Update role details, recruiter contacts, or current stage."
          : "Track a new role from wishlist through offer."
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Company name *</label>
            <input
              type="text"
              placeholder="e.g. Stripe"
              {...register("companyName")}
              className={inputClass}
            />
            {errors.companyName && (
              <p className="text-xs text-red-600 mt-1">{errors.companyName.message}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Job title *</label>
            <input
              type="text"
              placeholder="e.g. Software Engineer"
              {...register("jobTitle")}
              className={inputClass}
            />
            {errors.jobTitle && (
              <p className="text-xs text-red-600 mt-1">{errors.jobTitle.message}</p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Status</label>
            <select {...register("status")} className={inputClass}>
              {APPLICATION_STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {APPLICATION_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Source</label>
            <select {...register("source")} className={inputClass}>
              {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Applied date</label>
            <input type="date" {...register("appliedDate")} className={inputClass} />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Location</label>
            <input
              type="text"
              placeholder="e.g. Bengaluru / Remote"
              {...register("location")}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Job type</label>
            <select {...register("jobType")} className={inputClass}>
              {Object.entries(JOB_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Work mode</label>
            <select {...register("workMode")} className={inputClass}>
              {Object.entries(WORK_MODE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Salary range</label>
            <input
              type="text"
              placeholder="e.g. $120k – $150k"
              {...register("salaryRange")}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Resume used</label>
            <select {...register("resumeId")} className={inputClass}>
              <option value="">None selected</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} (v{r.version})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Job posting URL</label>
          <input
            type="url"
            placeholder="https://company.com/careers/..."
            {...register("jobUrl")}
            className={inputClass}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Recruiter name</label>
            <input
              type="text"
              placeholder="Optional"
              {...register("recruiterName")}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Recruiter email</label>
            <input
              type="email"
              placeholder="recruiter@company.com"
              {...register("recruiterEmail")}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Job description</label>
          <textarea
            rows={3}
            placeholder="Paste key responsibilities and requirements for reference or AI matching..."
            {...register("jobDescription")}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea
            rows={2}
            placeholder="Referrals, key dates, compensation thoughts..."
            {...register("notes")}
            className={inputClass}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#DCE3EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-[#DCE3EB] text-[#172B4D] hover:bg-[#F7F8FA] transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#3F6F68] hover:bg-[#315A54] text-white transition disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            {isEditing ? "Save changes" : "Add application"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
