import { importParsedResume } from "@team-sync/resumes";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function importParsedResumeHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    return await importParsedResume(ctx.user.sub, input.id);
  } catch (error) {
    throw toTRPCError(error);
  }
}
