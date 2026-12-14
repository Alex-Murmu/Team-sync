import { env } from "@team-sync/config";
import { sessionDurationMs } from "@team-sync/auth";
import type { Request, Response } from "express";

export const AUTH_COOKIE = "token";

/**
 * Reads the token from `Authorization: Bearer <token>` first (native clients,
 * tests, CLI) and falls back to the httpOnly cookie (browser).
 */
export function readAuthToken(req: Request): string | null {
  const header = req.headers.authorization;

  if (header?.startsWith("Bearer ")) {
    const value = header.slice("Bearer ".length).trim();
    if (value) return value;
  }

  return readCookie(req.headers.cookie, AUTH_COOKIE);
}

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;

    const raw = part.slice(separator + 1).trim();

    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  return null;
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionDurationMs(),
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}
