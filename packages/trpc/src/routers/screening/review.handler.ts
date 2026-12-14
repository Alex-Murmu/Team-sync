import { reviewScreeningReport } from "@team-sync/screening";
import type { ScreeningReportReviewInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function reviewScreeningReportHandler({
  input,
  ctx,
}: {
  input: ScreeningReportReviewInput;
  ctx: AuthedContext;
}) {
  try {
    return await reviewScreeningReport(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
