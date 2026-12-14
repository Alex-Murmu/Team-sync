import {
  getPublicUserById,
} from "@team-sync/auth";
import type { Context } from "../../context";

/**
 * Session probe used by the web shell on every page, including public ones.
 * It is intentionally public: guests get `{ user: null }` instead of a 401,
 * which keeps the browser console clean on the job board and landing pages.
 * Authorization itself still lives in protectedProcedure everywhere else.
 */
export async function meHandler({ ctx }: { ctx: Context }) {
  if (!ctx.user) {
    return { user: null };
  }

  const user = await getPublicUserById(ctx.user.sub);

  // Token is valid but the user row is gone (deleted account).
  return { user: user ?? null };
}
