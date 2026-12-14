import {
  createExperience,
  deleteExperience,
  listExperience,
  updateExperience,
} from "@team-sync/profiles";
import type {
  ExperienceInput,
  ExperienceUpdateInput,
} from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listExperienceHandler({ ctx }: { ctx: AuthedContext }) {
  return { experience: await listExperience(ctx.user.sub) };
}

export async function createExperienceHandler({
  input,
  ctx,
}: {
  input: ExperienceInput;
  ctx: AuthedContext;
}) {
  try {
    return { experience: await createExperience(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function updateExperienceHandler({
  input,
  ctx,
}: {
  input: ExperienceUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return { experience: await updateExperience(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function deleteExperienceHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await deleteExperience(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}
