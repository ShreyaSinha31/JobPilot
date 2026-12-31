import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

const ISSUER = "jobpilot-api";
const AUDIENCE = "jobpilot-client";

export interface SessionTokenPayload {
  sub: string;
  email: string;
  type: "session";
}

export function signSessionToken(userId: string, email: string): string {
  const payload: SessionTokenPayload = {
    sub: userId,
    email,
    type: "session",
  };
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
    issuer: ISSUER,
    audience: AUDIENCE,
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifySessionToken(token: string): SessionTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    typeof decoded.sub !== "string" ||
    typeof decoded.email !== "string" ||
    decoded.type !== "session"
  ) {
    throw new Error("Invalid token payload");
  }

  return decoded as SessionTokenPayload;
}
