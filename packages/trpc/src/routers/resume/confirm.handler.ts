import { confirmResume } from "@team-sync/resumes";
import { enqueue } from "@team-sync/queue";
import type { ResumeConfirmInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function confirmResumeHandler({
  input,
  ctx,
}: {
  input: ResumeConfirmInput;
  ctx: AuthedContext;
}) {
  try {
    const resume = await confirmResume(ctx.user.sub, input.resumeId);

    try {
      await enqueue("parse-resume", { resumeId: resume.id });
    } catch (error) {
      // The upload is safely stored. Surfacing a retry button is better than
      // failing the whole confirmation because Redis hiccupped.
      console.error(
        "[resume] could not enqueue parse job:",
        error instanceof Error ? error.message : error
      );
    }

    return { resume };
  } catch (error) {
    throw toTRPCError(error);
  }
}
