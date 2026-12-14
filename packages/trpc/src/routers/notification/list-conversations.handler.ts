import { listConversations } from "@team-sync/notifications";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listConversationsHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  try {
    return await listConversations(ctx.user.sub);
  } catch (error) {
    throw toTRPCError(error);
  }
}
