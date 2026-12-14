import { deleteScreeningTemplate } from "@team-sync/screening";
import type { ScreeningTemplateIdInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function deleteScreeningTemplateHandler({
  input,
  ctx,
}: {
  input: ScreeningTemplateIdInput;
  ctx: AuthedContext;
}) {
  try {
    return await deleteScreeningTemplate(ctx.user.sub, input.templateId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
