import { getInterviewStats } from "@team-sync/interviews";
import type { AuthedContext } from "../../context";

export async function getInterviewStatsHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  return { stats: await getInterviewStats(ctx.user.sub) };
}
