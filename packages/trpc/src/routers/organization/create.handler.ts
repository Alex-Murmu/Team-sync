import { createOrganization } from "@team-sync/organizations";
import type { OrganizationCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createOrganizationHandler({
  input,
  ctx,
}: {
  input: OrganizationCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await createOrganization(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
