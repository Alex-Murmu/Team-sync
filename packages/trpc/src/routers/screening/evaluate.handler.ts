import { evaluateScreening } from "@team-sync/screening";
import type { ScreeningReportGetInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function evaluateScreeningHandler({
  input,
  ctx,
}: {
  input: ScreeningReportGetInput;
  ctx: AuthedContext;
}) {
  try {
    return await evaluateScreening(input.reportId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
