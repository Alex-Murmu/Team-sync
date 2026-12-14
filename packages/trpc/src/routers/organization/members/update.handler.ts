import { updateOrganizationMember } from "@team-sync/organizations";
import type { MemberUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function updateMemberHandler({
  input,
  ctx,
}: {
  input: MemberUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return { member: await updateOrganizationMember(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
