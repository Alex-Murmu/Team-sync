import { listPublicJobs } from "@team-sync/jobs";
import type { JobListInput } from "@team-sync/types";
import type { Context } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listJobsHandler({
  input,
}: {
  input: JobListInput;
  ctx: Context;
}) {
  try {
    return await listPublicJobs(input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
