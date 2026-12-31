import "dotenv/config";

const parseOrigins = (raw: string | undefined): string[] => {
  if (!raw) return ["http://localhost:3000"];
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error(
    "JWT_SECRET is missing or shorter than 32 characters in environment variables"
  );
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing in environment variables");
}

const frontendOrigins = parseOrigins(process.env.FRONTEND_URL);

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5001,
  databaseUrl,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  frontendOrigins,
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  // Set COOKIE_SAME_SITE=none only when frontend and backend are on different domains over HTTPS
  cookieSameSite: (process.env.COOKIE_SAME_SITE || "lax") as "lax" | "strict" | "none",
  cookieSecure: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === "true"
    : isProduction,
  storageProvider: (process.env.STORAGE_PROVIDER || "local") as "local" | "s3",
  resumeStorageDir: process.env.RESUME_STORAGE_DIR || "./storage/resumes",
  aiProvider: (process.env.AI_PROVIDER || "").toLowerCase(),
  aiApiKey: process.env.AI_API_KEY || "",
  aiModel: process.env.AI_MODEL || "",
  aiBaseUrl: process.env.AI_BASE_URL || "",
};
