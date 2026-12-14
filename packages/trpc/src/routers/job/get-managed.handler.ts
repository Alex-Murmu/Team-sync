import { getOrganizationJob } from "@team-sync/jobs";
import type { JobIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getManagedJobHandler({
  input,
  ctx,
}: {
  input: JobIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await getOrganizationJob(ctx.user.sub, input.jobId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
