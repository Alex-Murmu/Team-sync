import { removeOrganizationMember } from "@team-sync/organizations";
import type { MemberRemoveInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function removeMemberHandler({
  input,
  ctx,
}: {
  input: MemberRemoveInput;
  ctx: AuthedContext;
}) {
  try {
    return await removeOrganizationMember(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
