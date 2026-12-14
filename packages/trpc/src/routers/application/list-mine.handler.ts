import { listMyApplications } from "@team-sync/applications";
import type { ApplicationListInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listMyApplicationsHandler({
  input,
  ctx,
}: {
  input: ApplicationListInput;
  ctx: AuthedContext;
}) {
  try {
    return await listMyApplications(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
