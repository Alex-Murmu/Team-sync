import { listOrganizationApplications } from "@team-sync/applications";
import type { ApplicationListInput } from "@team-sync/types";
import type { OrganizationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listOrganizationApplicationsHandler({
  input,
  ctx,
}: {
  input: OrganizationIdInput & ApplicationListInput;
  ctx: AuthedContext;
}) {
  try {
    return await listOrganizationApplications(
      ctx.user.sub,
      input.organizationId,
      input
    );
  } catch (error) {
    throw toTRPCError(error);
  }
}
