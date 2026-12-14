import { createResumeUpload } from "@team-sync/resumes";
import type { ResumeUploadInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createResumeUploadHandler({
  input,
  ctx,
}: {
  input: ResumeUploadInput;
  ctx: AuthedContext;
}) {
  try {
    return await createResumeUpload(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
