import { getOrganization } from "@team-sync/organizations";
import type { OrganizationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getOrganizationHandler({
  input,
  ctx,
}: {
  input: OrganizationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await getOrganization(ctx.user.sub, input.organizationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
