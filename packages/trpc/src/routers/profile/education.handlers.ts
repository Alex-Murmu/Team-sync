import {
  createEducation,
  deleteEducation,
  listEducation,
  updateEducation,
} from "@team-sync/profiles";
import type { EducationInput, EducationUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listEducationHandler({ ctx }: { ctx: AuthedContext }) {
  return { educations: await listEducation(ctx.user.sub) };
}

export async function createEducationHandler({
  input,
  ctx,
}: {
  input: EducationInput;
  ctx: AuthedContext;
}) {
  try {
    return { education: await createEducation(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function updateEducationHandler({
  input,
  ctx,
}: {
  input: EducationUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return { education: await updateEducation(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function deleteEducationHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await deleteEducation(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}
