import { revokeInvitation } from "@team-sync/organizations";
import type { InvitationRevokeInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function revokeInvitationHandler({
  input,
  ctx,
}: {
  input: InvitationRevokeInput;
  ctx: AuthedContext;
}) {
  try {
    return await revokeInvitation(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
