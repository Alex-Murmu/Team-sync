import { createScreeningTemplate } from "@team-sync/screening";
import type { ScreeningTemplateCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createScreeningTemplateHandler({
  input,
  ctx,
}: {
  input: ScreeningTemplateCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await createScreeningTemplate(ctx.user.sub, input.jobId, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
