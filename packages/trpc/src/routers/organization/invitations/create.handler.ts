import { createInvitation } from "@team-sync/organizations";
import type { InvitationCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function createInvitationHandler({
  input,
  ctx,
}: {
  input: InvitationCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return { invitation: await createInvitation(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
