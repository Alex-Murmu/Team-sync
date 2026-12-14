import { markNotificationRead } from "@team-sync/notifications";
import type { NotificationIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function markNotificationReadHandler({
  input,
  ctx,
}: {
  input: NotificationIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await markNotificationRead(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
