import { recruiterAnalytics } from "@team-sync/applications";
import type { OrganizationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function recruiterAnalyticsHandler({
  input,
  ctx,
}: {
  input: OrganizationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await recruiterAnalytics(ctx.user.sub, input.organizationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
