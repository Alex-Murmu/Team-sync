import { updateOrganization } from "@team-sync/organizations";
import type { OrganizationUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function updateOrganizationHandler({
  input,
  ctx,
}: {
  input: OrganizationUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return await updateOrganization(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
