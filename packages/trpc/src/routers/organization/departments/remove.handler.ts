import { deleteDepartment } from "@team-sync/organizations";
import type { DepartmentDeleteInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function deleteDepartmentHandler({
  input,
  ctx,
}: {
  input: DepartmentDeleteInput;
  ctx: AuthedContext;
}) {
  try {
    return await deleteDepartment(ctx.user.sub, input);
  } catch (error) {
    throw toTRPCError(error);
  }
}
