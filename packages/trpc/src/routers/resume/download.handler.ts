import { getResumeDownloadUrl } from "@team-sync/resumes";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function downloadResumeHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    return await getResumeDownloadUrl(ctx.user.sub, input.id);
  } catch (error) {
    throw toTRPCError(error);
  }
}
