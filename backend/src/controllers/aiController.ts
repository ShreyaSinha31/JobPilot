import type { Request, Response } from "express";
import { getAiStatus, runAiTask } from "../services/aiService.js";
import { aiTaskSchema } from "../validators/miscValidators.js";
import { asyncHandler, AppError } from "../utils/errors.js";

export const aiStatus = asyncHandler(async (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    ...getAiStatus(),
  });
});

export const executeAiTask = asyncHandler(async (req: Request, res: Response) => {
  const input = aiTaskSchema.parse(req.body);

  // Minimal task-specific input checks before spending API quota
  if (
    ["resume_analysis", "resume_match", "skill_gap", "resume_suggestions"].includes(input.task) &&
    !input.resumeText?.trim()
  ) {
    throw new AppError("Please paste your resume text to run this analysis.", 400, "MISSING_RESUME_TEXT");
  }

  if (
    ["jd_analysis", "resume_match", "skill_gap", "resume_suggestions"].includes(input.task) &&
    !input.jobDescription?.trim()
  ) {
    throw new AppError("Please paste the job description to run this analysis.", 400, "MISSING_JOB_DESCRIPTION");
  }

  if (
    ["interview_questions", "interview_prep", "follow_up_message"].includes(input.task) &&
    !input.jobTitle?.trim() &&
    !input.jobDescription?.trim() &&
    !input.companyName?.trim()
  ) {
    throw new AppError(
      "Please provide at least a company name, role title, or job description.",
      400,
      "MISSING_CONTEXT"
    );
  }

  const result = await runAiTask(input);

  res.status(200).json({
    success: true,
    task: input.task,
    ...result,
  });
});
