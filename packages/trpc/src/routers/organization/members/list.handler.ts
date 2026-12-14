import { listOrganizationMembers } from "@team-sync/organizations";
import type { OrganizationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function listMembersHandler({
  input,
  ctx,
}: {
  input: OrganizationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return {
      members: await listOrganizationMembers(ctx.user.sub, input.organizationId),
    };
  } catch (error) {
    throw toTRPCError(error);
  }
}
