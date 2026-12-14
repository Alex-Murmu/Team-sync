import { getProfile } from "@team-sync/profiles";
import { TRPCError } from "@trpc/server";
import type { AuthedContext } from "../../context";

export async function getProfileHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  const profile = await getProfile(ctx.user.sub);

  if (!profile) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Profile not found",
    });
  }

  return { profile };
}
