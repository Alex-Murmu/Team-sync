import { switchOrganization } from "@team-sync/organizations";
import type { OrganizationSwitchInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function switchOrganizationHandler({
  input,
  ctx,
}: {
  input: OrganizationSwitchInput;
  ctx: AuthedContext;
}) {
  try {
    return await switchOrganization(ctx.user.sub, input.organizationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
