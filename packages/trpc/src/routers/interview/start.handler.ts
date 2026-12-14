import { startInterview } from "@team-sync/interviews";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function startInterviewHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    return { interview: await startInterview(ctx.user.sub, input.id) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
