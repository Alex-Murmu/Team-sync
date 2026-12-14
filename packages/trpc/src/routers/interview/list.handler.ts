import { listInterviews } from "@team-sync/interviews";
import type { AuthedContext } from "../../context";

export async function listInterviewsHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  return { interviews: await listInterviews(ctx.user.sub) };
}
