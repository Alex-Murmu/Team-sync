import { listMessages } from "@team-sync/notifications";
import type { MessageListInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listMessagesHandler({
  input,
  ctx,
}: {
  input: MessageListInput;
  ctx: AuthedContext;
}) {
  try {
    return await listMessages(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
