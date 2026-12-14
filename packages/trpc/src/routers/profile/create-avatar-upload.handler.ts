import { createAvatarUpload } from "@team-sync/profiles";
import type { AvatarUploadInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function createAvatarUploadHandler({
  input,
  ctx,
}: {
  input: AvatarUploadInput;
  ctx: AuthedContext;
}) {
  try {
    return await createAvatarUpload(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
