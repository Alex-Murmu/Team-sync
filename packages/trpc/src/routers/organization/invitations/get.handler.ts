import { getInvitationForUser } from "@team-sync/organizations";
import type { InvitationTokenInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function getInvitationHandler({
  input,
  ctx,
}: {
  input: InvitationTokenInput;
  ctx: AuthedContext;
}) {
  try {
    return await getInvitationForUser(ctx.user.sub, input.token);
  } catch (error) {
    throw toTRPCError(error);
  }
}
