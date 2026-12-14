import { createInterview } from "@team-sync/interviews";
import type { InterviewCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createInterviewHandler({
  input,
  ctx,
}: {
  input: InterviewCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return { interview: await createInterview(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
