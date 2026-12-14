import { updateJob } from "@team-sync/jobs";
import type { JobUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function updateJobHandler({
  input,
  ctx,
}: {
  input: JobUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return await updateJob(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
