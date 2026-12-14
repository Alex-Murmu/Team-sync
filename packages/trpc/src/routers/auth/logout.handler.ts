import { revokeSession } from "@team-sync/auth";
import type { Context } from "../../context";
import { clearAuthCookie } from "../../lib/cookies";

export async function logoutHandler({ ctx }: { ctx: Context }) {
  if (ctx.token) {
    try {
      // Revoking the session is what makes logout meaningful for a JWT.
      await revokeSession(ctx.token);
    } catch {
      // Best effort: the client must still be able to drop its cookie if the
      // database is briefly unavailable.
    }
  }

  clearAuthCookie(ctx.res);
  ctx.res.setHeader("Cache-Control", "no-store");

  return { success: true };
}
