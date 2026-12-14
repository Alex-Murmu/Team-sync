import { prisma, type OrganizationRole } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import type {
  MemberRemoveInput,
  MemberUpdateInput,
} from "@team-sync/types";
import {
  ORGANIZATION_ROLE_RANK,
  isPrivilegedRole,
  memberInclude,
  requireMembership,
  requireOrganizationRole,
} from "./service";

function sortMembers<T extends { role: OrganizationRole; createdAt: Date }>(
  members: T[]
): T[] {
  return [...members].sort(
    (left, right) =>
      ORGANIZATION_ROLE_RANK[right.role] -
        ORGANIZATION_ROLE_RANK[left.role] ||
      left.createdAt.getTime() - right.createdAt.getTime()
  );
}

export async function listOrganizationMembers(
  userId: string,
  organizationId: string
) {
  await requireMembership(userId, organizationId);

  const members = await prisma.organizationMember.findMany({
    where: { organizationId },
    include: memberInclude,
    orderBy: { createdAt: "asc" },
  });

  return sortMembers(members);
}

/**
 * Owners manage everyone. Admins manage recruiters and interviewers, but never
 * other admins or owners, so privilege cannot escalate sideways.
 */
function assertCanManageTarget(
  actorRole: OrganizationRole,
  targetRole: OrganizationRole,
  nextRole?: OrganizationRole
) {
  const touchesPrivileged =
    isPrivilegedRole(targetRole) ||
    (nextRole !== undefined && isPrivilegedRole(nextRole));

  if (touchesPrivileged && actorRole !== "OWNER") {
    throw new AppError(
      "FORBIDDEN",
      "Only an owner can manage admins and owners"
    );
  }
}

async function findMember(organizationId: string, memberId: string) {
  const member = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId },
    include: memberInclude,
  });

  if (!member) {
    throw new AppError("NOT_FOUND", "Member not found");
  }

  return member;
}

async function assertDepartmentBelongsToOrganization(
  organizationId: string,
  departmentId: string | null
) {
  if (!departmentId) return;

  const department = await prisma.department.findFirst({
    where: { id: departmentId, organizationId },
    select: { id: true },
  });

  if (!department) {
    throw new AppError("NOT_FOUND", "Department not found");
  }
}

export async function updateOrganizationMember(
  userId: string,
  input: MemberUpdateInput
) {
  const actor = await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);
  const target = await findMember(input.organizationId, input.memberId);

  assertCanManageTarget(actor.role, target.role, input.role);

  if (input.role && input.role !== target.role) {
    if (target.role === "OWNER" && input.role !== "OWNER") {
      const owners = await prisma.organizationMember.count({
        where: { organizationId: input.organizationId, role: "OWNER" },
      });

      if (owners <= 1) {
        throw new AppError("LAST_OWNER", "The workspace needs at least one owner");
      }
    }
  }

  await assertDepartmentBelongsToOrganization(
    input.organizationId,
    input.departmentId ?? null
  );

  if (input.role === undefined && input.departmentId === undefined) {
    return target;
  }

  return prisma.organizationMember.update({
    where: { id: target.id },
    data: {
      ...(input.role === undefined ? {} : { role: input.role }),
      ...(input.departmentId === undefined
        ? {}
        : { departmentId: input.departmentId }),
    },
    include: memberInclude,
  });
}

export async function removeOrganizationMember(
  userId: string,
  input: MemberRemoveInput
) {
  const actor = await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);
  const target = await findMember(input.organizationId, input.memberId);

  assertCanManageTarget(actor.role, target.role);

  if (target.role === "OWNER") {
    const owners = await prisma.organizationMember.count({
      where: { organizationId: input.organizationId, role: "OWNER" },
    });

    if (owners <= 1) {
      throw new AppError("LAST_OWNER", "The workspace needs at least one owner");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.organizationMember.delete({ where: { id: target.id } });

    // Do not leave the removed user pointing at a workspace they lost access
    // to; move them to another membership when one exists.
    const next = await tx.organizationMember.findFirst({
      where: { userId: target.userId },
      orderBy: { createdAt: "asc" },
      select: { organizationId: true },
    });

    await tx.user.updateMany({
      where: {
        id: target.userId,
        activeOrganizationId: input.organizationId,
      },
      data: { activeOrganizationId: next?.organizationId ?? null },
    });
  });

  return { removed: true };
}
