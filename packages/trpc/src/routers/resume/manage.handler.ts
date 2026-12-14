import { deleteResume, getResume, setPrimaryResume } from "@team-sync/resumes";
import { enqueue } from "@team-sync/queue";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function setPrimaryResumeHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await setPrimaryResume(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function deleteResumeHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await deleteResume(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function reparseResumeHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    // Verify ownership before letting anyone queue work for a resume id.
    await getResume(ctx.user.sub, input.id);
    await enqueue("parse-resume", { resumeId: input.id });
    return { queued: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}
