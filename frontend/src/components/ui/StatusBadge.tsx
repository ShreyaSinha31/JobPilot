import { APPLICATION_STATUS_META, INTERVIEW_OUTCOME_META } from "@/lib/constants";
import type { ApplicationStatus, InterviewOutcome } from "@/types";

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const meta = APPLICATION_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function InterviewOutcomeBadge({ outcome }: { outcome: InterviewOutcome }) {
  const meta = INTERVIEW_OUTCOME_META[outcome];
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${meta.bg} ${meta.text} ${meta.border}`}
    >
      {meta.label}
    </span>
  );
}
