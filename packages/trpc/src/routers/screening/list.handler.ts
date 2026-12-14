import { listScreeningTemplates } from "@team-sync/screening";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listScreeningTemplatesHandler({
  input,
  ctx,
}: {
  input: { organizationId: string };
  ctx: AuthedContext;
}) {
  try {
    return await listScreeningTemplates(ctx.user.sub, input.organizationId);
  } catch (error) {
    throw toTRPCError(error);
  }
}
