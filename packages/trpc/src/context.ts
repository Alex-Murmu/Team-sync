import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { findActiveSession, verifyToken } from "@team-sync/auth";
import type { AuthTokenPayload } from "@team-sync/types";
import { readAuthToken } from "./lib/cookies";

export type Context = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  /** Raw bearer token or cookie value, when the client sent one. */
  token: string | null;
  /** Verified JWT payload, but only while its session row is active. */
  user: AuthTokenPayload | null;
};

export type AuthedContext = Context & {
  user: NonNullable<Context["user"]>;
};

export async function createContext({
  req,
  res,
}: CreateExpressContextOptions): Promise<Context> {
  const token = readAuthToken(req);

  if (!token) {
    return { req, res, token: null, user: null };
  }

  try {
    // Verifying the JWT proves who signed it; the session row proves it was not
    // revoked by logout. Both are required.
    const payload = verifyToken(token);
    const session = await findActiveSession(token);

    return { req, res, token, user: session ? payload : null };
  } catch {
    // Expired/malformed token, or the database is unavailable. Fail closed.
    return { req, res, token, user: null };
  }
}
