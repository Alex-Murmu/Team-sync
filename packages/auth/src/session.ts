import { prisma } from "@team-sync/database";
import type { SessionRecord } from "@team-sync/types";
import { DEFAULT_SESSION_MS, hashToken, verifyToken } from "./token";

/** 
 * Persists the session for an already-signed token. Storing the token digest
 * (not the token) is what allows `logout` to revoke a stateless JWT.
 */
export async function createSession(
  userId: string,
  token: string
): Promise<void> {
  const payload = verifyToken(token);
  const expiresAt =
    typeof payload.exp === "number"
      ? new Date(payload.exp * 1_000)
      : new Date(Date.now() + DEFAULT_SESSION_MS);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt,
    },
  });
}

export async function findActiveSession(
  token: string
): Promise<SessionRecord | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!session) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;

  return session;
}

export async function revokeSession(token: string): Promise<void> {
  await prisma.session.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Used later by "log out everywhere" and password changes. */
export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
