import { updateScreeningTemplate } from "@team-sync/screening";
import type { ScreeningTemplateUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function updateScreeningTemplateHandler({
  input,
  ctx,
}: {
  input: ScreeningTemplateUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    const { templateId, ...rest } = input;
    return await updateScreeningTemplate(
      ctx.user.sub,
      templateId,
      rest
    );
  } catch (error) {
    throw toTRPCError(error);
  }
}
