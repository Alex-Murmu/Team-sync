import { createNotification } from "@team-sync/notifications";
import type { NotificationCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createNotificationHandler({
  input,
  ctx,
}: {
  input: NotificationCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await createNotification(ctx.user.sub, input.userId, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
