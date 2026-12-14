import { regenerateInterviewQuestions } from "@team-sync/interviews";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function regenerateInterviewHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    return {
      interview: await regenerateInterviewQuestions(ctx.user.sub, input.id),
    };
  } catch (error) {
    throw toTRPCError(error);
  }
}
