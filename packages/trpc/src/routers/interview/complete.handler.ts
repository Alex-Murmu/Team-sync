import {
  evaluateInterviewSession,
  markInterviewComplete,
} from "@team-sync/interviews";
import { enqueue } from "@team-sync/queue";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function completeInterviewHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    const result = await markInterviewComplete(ctx.user.sub, input.id);

    if (result.status === "EVALUATING") {
      try {
        await enqueue("evaluate-interview", { interviewId: input.id });
      } catch (error) {
        // Redis can be unavailable in local setups. Do not strand the
        // interview in EVALUATING; fall back to inline scoring.
        console.error(
          "[interview] could not enqueue evaluation, running inline:",
          error instanceof Error ? error.message : error
        );
        await evaluateInterviewSession(input.id);
        return { status: "EVALUATED" as const };
      }
    }

    return result;
  } catch (error) {
    throw toTRPCError(error);
  }
}
