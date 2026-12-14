import { toggleSavedJob } from "@team-sync/jobs";
import type { SavedJobInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function toggleSavedJobHandler({
  input,
  ctx,
}: {
  input: SavedJobInput;
  ctx: AuthedContext;
}) {
  try {
    return await toggleSavedJob(ctx.user.sub, input.jobId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
