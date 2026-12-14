import { confirmAvatar } from "@team-sync/profiles";
import type { AvatarCompleteInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function confirmAvatarHandler({
  input,
  ctx,
}: {
  input: AvatarCompleteInput;
  ctx: AuthedContext;
}) {
  try {
    return await confirmAvatar(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
