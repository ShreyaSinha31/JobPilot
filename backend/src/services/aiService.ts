import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

export type AiTask =
  | "resume_analysis"
  | "jd_analysis"
  | "resume_match"
  | "skill_gap"
  | "resume_suggestions"
  | "interview_questions"
  | "interview_prep"
  | "follow_up_message";

export interface AiRequestInput {
  task: AiTask;
  resumeText?: string;
  jobDescription?: string;
  companyName?: string;
  jobTitle?: string;
  recruiterName?: string;
  roundType?: string;
  extraContext?: string;
}

export function getAiStatus() {
  const provider = env.aiProvider;
  const hasKey = Boolean(env.aiApiKey && env.aiApiKey.trim().length > 0);
  const supported = ["gemini", "openai", "openai_compatible"].includes(provider);

  const configured = hasKey && supported;
  const defaultModel =
    provider === "gemini"
      ? "gemini-2.5-flash"
      : provider === "openai"
      ? "gpt-4o-mini"
      : env.aiModel;

  return {
    configured,
    provider: configured ? provider : null,
    model: configured ? env.aiModel || defaultModel : null,
    supportedProviders: ["gemini", "openai", "openai_compatible"],
    message: configured
      ? "AI assistant is configured and ready."
      : "AI features require a backend API key. Configure AI_PROVIDER (gemini, openai, or openai_compatible) and AI_API_KEY in backend/.env to enable live responses.",
  };
}

function buildPrompts(input: AiRequestInput): { system: string; user: string } {
  const system = [
    "You are JobPilot's honest, practical career assistant.",
    "STRICT RULES:",
    "- Never fabricate qualifications, experience, metrics, or skills not present in the user's input.",
    "- Frame every recommendation clearly as an optional suggestion.",
    "- Use crisp Markdown formatting with clear headings and bullet points.",
    "- Keep responses concise, actionable, and free of filler.",
  ].join("\n");

  const meta = [
    input.companyName ? `Company: ${input.companyName}` : "",
    input.jobTitle ? `Role: ${input.jobTitle}` : "",
    input.recruiterName ? `Recruiter: ${input.recruiterName}` : "",
    input.roundType ? `Interview Round: ${input.roundType}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const blocks: string[] = [];
  if (meta) blocks.push(meta);
  if (input.resumeText) blocks.push(`## Resume Content\n${input.resumeText}`);
  if (input.jobDescription) blocks.push(`## Job Description\n${input.jobDescription}`);
  if (input.extraContext) blocks.push(`## Additional Context\n${input.extraContext}`);

  const taskInstruction: Record<AiTask, string> = {
    resume_analysis:
      "Analyze this resume honestly. Cover: (1) Overall clarity & structure, (2) Key strengths supported by the text, (3) Areas to tighten or quantify, and (4) Concrete ATS readability notes. Do not invent achievements.",
    jd_analysis:
      "Break down this job description into: (1) Core responsibilities, (2) Required technical & soft skills, (3) Nice-to-have skills, (4) Seniority & domain signals, and (5) Potential ambiguities or questions to ask the recruiter.",
    resume_match:
      "Compare the resume against the job description objectively. Provide: (1) Estimated alignment summary (strong / moderate / low with reasoning — not a fake precision guarantee), (2) Matching requirements with evidence from the resume, (3) Missing or unclear requirements, and (4) Honest positioning suggestions.",
    skill_gap:
      "Identify concrete skill and experience gaps between the resume and the target role. Group them into Critical Gaps, Partial Matches, and Nice-to-Haves, with practical study or project suggestions to close each gap.",
    resume_suggestions:
      "Suggest targeted, truthful improvements to better align this resume with the role. Show Before -> Suggested Rewrite examples using ONLY facts already present in the resume (use [Metric] placeholders where the user should supply real numbers).",
    interview_questions:
      "Generate a structured set of realistic interview questions tailored to this role and context: (1) Technical / domain questions, (2) Behavioral questions, (3) System or problem-solving prompts, and (4) Smart questions the candidate can ask the interviewer.",
    interview_prep:
      "Create a focused interview preparation checklist covering: likely topics to review, stories/projects from the resume to prepare, key company/role angles, and practical pacing tips.",
    follow_up_message:
      "Draft a polite, concise recruiter follow-up message (under 150 words) suitable for email or LinkedIn. Include a clear subject line and placeholders for any missing details.",
  };

  return {
    system,
    user: `${taskInstruction[input.task]}\n\n${blocks.join("\n\n")}`,
  };
}

export async function runAiTask(input: AiRequestInput) {
  const status = getAiStatus();
  if (!status.configured || !status.provider || !status.model) {
    throw new AppError(
      status.message,
      503,
      "AI_NOT_CONFIGURED"
    );
  }

  const { system, user } = buildPrompts(input);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    if (status.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        status.model
      )}:generateContent?key=${encodeURIComponent(env.aiApiKey)}`;

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1600 },
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        console.error("Gemini API error:", response.status, errBody.slice(0, 300));
        throw new AppError(
          "The configured AI provider returned an error. Please check your API key and model name.",
          502,
          "AI_PROVIDER_ERROR"
        );
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() || "";

      if (!text) {
        throw new AppError("AI provider returned an empty response.", 502, "AI_EMPTY_RESPONSE");
      }

      return {
        provider: status.provider,
        model: status.model,
        content: text,
        disclaimer:
          "AI-generated suggestions are assistive drafts. Review carefully and only include truthful qualifications.",
      };
    }

    // OpenAI or OpenAI-compatible chat completions endpoint
    const baseUrl = (env.aiBaseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.aiApiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: status.model,
        temperature: 0.4,
        max_tokens: 1600,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error("OpenAI-compatible API error:", response.status, errBody.slice(0, 300));
      throw new AppError(
        "The configured AI provider returned an error. Please check your API key, base URL, and model name.",
        502,
        "AI_PROVIDER_ERROR"
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim() || "";

    if (!text) {
      throw new AppError("AI provider returned an empty response.", 502, "AI_EMPTY_RESPONSE");
    }

    return {
      provider: status.provider,
      model: status.model,
      content: text,
      disclaimer:
        "AI-generated suggestions are assistive drafts. Review carefully and only include truthful qualifications.",
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === "AbortError") {
      throw new AppError("AI request timed out. Please try again.", 504, "AI_TIMEOUT");
    }
    throw new AppError("Failed to communicate with the AI provider.", 502, "AI_NETWORK_ERROR");
  } finally {
    clearTimeout(timeout);
  }
}
