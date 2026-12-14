import { applicationStats } from "@team-sync/applications";
import type { OrganizationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function applicationStatsHandler({
  input,
  ctx,
}: {
  input: OrganizationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await applicationStats(ctx.user.sub, input.organizationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
