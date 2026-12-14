import { createJob } from "@team-sync/jobs";
import type { JobCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createJobHandler({
  input,
  ctx,
}: {
  input: JobCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await createJob(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
