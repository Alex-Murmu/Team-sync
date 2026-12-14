import { createHash, randomUUID } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "@team-sync/config";
import type { AuthTokenPayload } from "@team-sync/types";

const JWT_ALGORITHM = "HS256" as const;

export const DEFAULT_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const DURATION_UNITS: Record<string, number> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

/** Parses the `jsonwebtoken`-style expiry used by JWT_EXPIRES_IN ("7d", "12h"). */
export function durationToMs(value: string): number | null {
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(value.trim());
  if (!match) return null;

  const amountRaw = match[1];
  if (!amountRaw) return null;

  const amount = Number.parseInt(amountRaw, 10);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const unit = (match[2] ?? "s").toLowerCase();
  return amount * (DURATION_UNITS[unit] ?? 1_000);
}

/** Same lifetime as the JWT, so the cookie and the session row expire together. */
export function sessionDurationMs(): number {
  return durationToMs(env.JWT_EXPIRES_IN) ?? DEFAULT_SESSION_MS;
}

export function signToken(
  payload: Pick<AuthTokenPayload, "sub" | "email">
): string {
  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    // A unique id makes every token distinct even within the same second,
    // which keeps sessions.token_hash unique.
    jwtid: randomUUID(),
  };

  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyToken(token: string): AuthTokenPayload {
  return jwt.verify(token, env.JWT_SECRET, {
    algorithms: [JWT_ALGORITHM],
  }) as AuthTokenPayload;
}

/** Sessions store a digest, never the bearer token itself. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
