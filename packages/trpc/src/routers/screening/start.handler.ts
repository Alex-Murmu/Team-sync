import { startScreening } from "@team-sync/screening";
import type { ScreeningStartInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function startScreeningHandler({
  input,
  ctx,
}: {
  input: ScreeningStartInput;
  ctx: AuthedContext;
}) {
  try {
    return await startScreening(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
