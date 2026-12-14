import { getScreeningReport } from "@team-sync/screening";
import type { ScreeningReportGetInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getScreeningReportHandler({
  input,
  ctx,
}: {
  input: ScreeningReportGetInput;
  ctx: AuthedContext;
}) {
  try {
    return await getScreeningReport(ctx.user.sub, input.reportId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
