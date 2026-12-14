import { createConversation } from "@team-sync/notifications";
import type { ConversationCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createConversationHandler({
  input,
  ctx,
}: {
  input: ConversationCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await createConversation(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
