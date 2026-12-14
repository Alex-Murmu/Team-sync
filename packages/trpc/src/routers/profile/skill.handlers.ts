import {
  createSkill,
  deleteSkill,
  listSkills,
  updateSkill,
} from "@team-sync/profiles";
import type { SkillInput, SkillUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listSkillsHandler({ ctx }: { ctx: AuthedContext }) {
  return { skills: await listSkills(ctx.user.sub) };
}

export async function createSkillHandler({
  input,
  ctx,
}: {
  input: SkillInput;
  ctx: AuthedContext;
}) {
  try {
    return { skill: await createSkill(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function updateSkillHandler({
  input,
  ctx,
}: {
  input: SkillUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return { skill: await updateSkill(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function deleteSkillHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await deleteSkill(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}
