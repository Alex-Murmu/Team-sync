import { recommendJobs } from "@team-sync/applications";
import type { JobRecommendationInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function recommendJobsHandler({
  input,
  ctx,
}: {
  input: JobRecommendationInput;
  ctx: AuthedContext;
}) {
  try {
    return await recommendJobs(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
