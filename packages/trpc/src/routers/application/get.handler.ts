import { getApplication } from "@team-sync/applications";
import type { ApplicationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getApplicationHandler({
  input,
  ctx,
}: {
  input: ApplicationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await getApplication(ctx.user.sub, input.applicationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
