import { getPrimaryResumeText, listResumes } from "@team-sync/resumes";
import type { AuthedContext } from "../../context";

export async function listResumesHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  const [resumes, primary] = await Promise.all([
    listResumes(ctx.user.sub),
    getPrimaryResumeText(ctx.user.sub),
  ]);

  return {
    resumes,
    hasParsedText: primary !== null,
  };
}
