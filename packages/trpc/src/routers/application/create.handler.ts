import { createApplication } from "@team-sync/applications";
import type { ApplicationCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createApplicationHandler({
  input,
  ctx,
}: {
  input: ApplicationCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return await createApplication(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
