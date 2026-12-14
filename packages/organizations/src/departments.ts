import { prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import type {
  DepartmentCreateInput,
  DepartmentDeleteInput,
  DepartmentUpdateInput,
} from "@team-sync/types";
import {
  isUniqueViolation,
  requireMembership,
  requireOrganizationRole,
} from "./service";

const departmentSelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { members: true } },
} as const;

export async function listDepartments(
  userId: string,
  organizationId: string
) {
  await requireMembership(userId, organizationId);

  return prisma.department.findMany({
    where: { organizationId },
    orderBy: { name: "asc" },
    select: departmentSelect,
  });
}

export async function createDepartment(
  userId: string,
  input: DepartmentCreateInput
) {
  await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);

  try {
    return await prisma.department.create({
      data: {
        organizationId: input.organizationId,
        name: input.name,
        description: input.description.trim() || null,
      },
      select: departmentSelect,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(
        "DEPARTMENT_EXISTS",
        "A department with that name already exists"
      );
    }
    throw error;
  }
}

async function findDepartment(organizationId: string, departmentId: string) {
  const department = await prisma.department.findFirst({
    where: { id: departmentId, organizationId },
    select: { id: true },
  });

  if (!department) {
    throw new AppError("NOT_FOUND", "Department not found");
  }

  return department;
}

export async function updateDepartment(
  userId: string,
  input: DepartmentUpdateInput
) {
  await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);
  await findDepartment(input.organizationId, input.departmentId);

  try {
    return await prisma.department.update({
      where: { id: input.departmentId },
      data: {
        name: input.name,
        description: input.description.trim() || null,
      },
      select: departmentSelect,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(
        "DEPARTMENT_EXISTS",
        "A department with that name already exists"
      );
    }
    throw error;
  }
}

export async function deleteDepartment(
  userId: string,
  input: DepartmentDeleteInput
) {
  await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);
  await findDepartment(input.organizationId, input.departmentId);

  await prisma.department.delete({ where: { id: input.departmentId } });

  return { removed: true };
}
