import { getPublicJobBySlug } from "@team-sync/jobs";
import type { JobSlugInput } from "@team-sync/types";
import type { Context } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function getJobBySlugHandler({
  input,
  ctx,
}: {
  input: JobSlugInput;
  ctx: Context;
}) {
  try {
    return await getPublicJobBySlug(
      input.slug,
      ctx.user?.sub,
      input.countView ?? true
    );
  } catch (error) {
    throw toTRPCError(error);
  }
}
