import { listSavedJobIds } from "@team-sync/jobs";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function listSavedJobIdsHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  try {
    return await listSavedJobIds(ctx.user.sub);
  } catch (error) {
    throw toTRPCError(error);
  }
}
