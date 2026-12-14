import { acceptInvitation } from "@team-sync/organizations";
import type { InvitationTokenInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function acceptInvitationHandler({
  input,
  ctx,
}: {
  input: InvitationTokenInput;
  ctx: AuthedContext;
}) {
  try {
    return await acceptInvitation(ctx.user.sub, input.token);
  } catch (error) {
    throw toTRPCError(error);
  }
}
