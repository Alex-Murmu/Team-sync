import { deleteInterview } from "@team-sync/interviews";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function deleteInterviewHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await deleteInterview(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}
