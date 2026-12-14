import { getInterview } from "@team-sync/interviews";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getInterviewHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    return { interview: await getInterview(ctx.user.sub, input.id) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
