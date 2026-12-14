import { screeningStats } from "@team-sync/screening";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function screeningStatsHandler({
  input,
  ctx,
}: {
  input: { organizationId: string };
  ctx: AuthedContext;
}) {
  try {
    return await screeningStats(ctx.user.sub, input.organizationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
