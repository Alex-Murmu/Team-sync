import { createDepartment } from "@team-sync/organizations";
import type { DepartmentCreateInput } from "@team-sync/types";
import type { AuthedContext } from "../../../context";
import { toTRPCError } from "../../../lib/errors";

export async function createDepartmentHandler({
  input,
  ctx,
}: {
  input: DepartmentCreateInput;
  ctx: AuthedContext;
}) {
  try {
    return { department: await createDepartment(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}
