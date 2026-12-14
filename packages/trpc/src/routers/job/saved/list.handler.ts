import { listSavedJobs } from "@team-sync/jobs";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function listSavedJobsHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  try {
    return await listSavedJobs(ctx.user.sub);
  } catch (error) {
    throw toTRPCError(error);
  }
}
