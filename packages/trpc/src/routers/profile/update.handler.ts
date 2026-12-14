import { updateProfile } from "@team-sync/profiles";
import type { ProfileUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function updateProfileHandler({
  input,
  ctx,
}: {
  input: ProfileUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    const profile = await updateProfile(ctx.user.sub, input);
    return { profile };
  } catch (error) {
    throw toTRPCError(error);
  }
}
