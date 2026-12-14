import { listNotifications } from "@team-sync/notifications";
import type { NotificationListInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listNotificationsHandler({
  input,
  ctx,
}: {
  input: NotificationListInput;
  ctx: AuthedContext;
}) {
  try {
    return await listNotifications(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
