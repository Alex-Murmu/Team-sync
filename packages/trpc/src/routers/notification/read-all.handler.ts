import { markAllNotificationsRead } from "@team-sync/notifications";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function markAllNotificationsReadHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  try {
    return await markAllNotificationsRead(ctx.user.sub);
  } catch (error) {
    throw toTRPCError(error);
  }
}
