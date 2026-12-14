import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from "@team-sync/profiles";
import type { ProjectInput, ProjectUpdateInput } from "@team-sync/types";
import type { AuthedContext } from "../../context";
import { toTRPCError } from "../../lib/errors";

export async function listProjectsHandler({ ctx }: { ctx: AuthedContext }) {
  return { projects: await listProjects(ctx.user.sub) };
}

export async function createProjectHandler({
  input,
  ctx,
}: {
  input: ProjectInput;
  ctx: AuthedContext;
}) {
  try {
    return { project: await createProject(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function updateProjectHandler({
  input,
  ctx,
}: {
  input: ProjectUpdateInput;
  ctx: AuthedContext;
}) {
  try {
    return { project: await updateProject(ctx.user.sub, input) };
  } catch (error) {
    throw toTRPCError(error);
  }
}

export async function deleteProjectHandler({
  input,
  ctx,
}: {
  input: { id: string };
  ctx: AuthedContext;
}) {
  try {
    await deleteProject(ctx.user.sub, input.id);
    return { success: true };
  } catch (error) {
    throw toTRPCError(error);
  }
}
