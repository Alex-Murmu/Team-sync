import { getProfileCompletion } from "@team-sync/profiles";
import type { AuthedContext } from "../../context";

export async function getProfileCompletionHandler({
  ctx,
}: {
  ctx: AuthedContext;
}) {
  return { completion: await getProfileCompletion(ctx.user.sub) };
}
