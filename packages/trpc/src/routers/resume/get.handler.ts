import { getResume } from "@team-sync/resumes";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getResumeHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    return { resume: await getResume(ctx.user.sub, input.id) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
