import { analyzeSkillGap } from "@team-sync/applications";
import type { SkillGapAnalysisInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function skillGapAnalysisHandler({
  input,
  ctx,
}: {
  input: SkillGapAnalysisInput;
  ctx: AuthedContext;
}) {
  try {
    return await analyzeSkillGap(ctx.user.sub, input.jobId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
