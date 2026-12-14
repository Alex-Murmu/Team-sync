import { listOrganizationInvitations } from "@team-sync/organizations";
import type { OrganizationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function listInvitationsHandler({
  input,
  ctx,
}: {
  input: OrganizationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return {
      invitations: await listOrganizationInvitations(
        ctx.user.sub,
        input.organizationId
      ),
    };
  } catch (error) {
    throw toTRPCError(error);
  }
}
