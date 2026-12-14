import { listOrganizations } from "@team-sync/organizations";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listOrganizationsHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  try {
    return { organizations: await listOrganizations(ctx.user.sub) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
