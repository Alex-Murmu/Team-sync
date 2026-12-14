import { updateDepartment } from "@team-sync/organizations";
import type { DepartmentUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function updateDepartmentHandler({
  input,
  ctx,
}: {
  input: DepartmentUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return { department: await updateDepartment(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
