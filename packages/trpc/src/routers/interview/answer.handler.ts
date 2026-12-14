import { saveInterviewAnswer } from "@team-sync/interviews";
import type { InterviewAnswerInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function saveInterviewAnswerHandler({
  input,
  ctx,
}: {
  input: InterviewAnswerInput;
  ctx: AuthedContext;
}) {
  try {
    return await saveInterviewAnswer(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
