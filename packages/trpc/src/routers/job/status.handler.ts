import { updateJobStatus } from "@team-sync/jobs";
import type { JobStatusUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function updateJobStatusHandler({
  input,
  ctx,
}: {
  input: JobStatusUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return await updateJobStatus(ctx.user.sub, input.jobId, input.status);
  } catch (error) {
    throw toTRPCError(error);
  }
}
