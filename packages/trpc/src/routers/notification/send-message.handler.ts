import { sendMessage } from "@team-sync/notifications";
import type { MessageCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function sendMessageHandler({
  input,
  ctx,
}: {
  input: MessageCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await sendMessage(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
