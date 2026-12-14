import { updateApplicationStatus } from "@team-sync/applications";
import type { ApplicationStatusUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function updateApplicationStatusHandler({
  input,
  ctx,
}: {
  input: ApplicationStatusUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return await updateApplicationStatus(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
