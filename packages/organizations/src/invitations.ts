import { randomBytes } from "node:crypto";
import { prisma, type Prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import type {
  InvitationCreateInput,
  InvitationRevokeInput,
} from "@team-sync/types";
import {
  isPrivilegedRole,
  requireOrganizationRole,
} from "./service";

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const invitationSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  token: true,
  expiresAt: true,
  acceptedAt: true,
  createdAt: true,
  invitedBy: { select: { name: true, email: true } },
  department: { select: { id: true, name: true } },
} satisfies Prisma.InvitationSelect;

const publicInvitationSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  expiresAt: true,
  createdAt: true,
  invitedBy: { select: { name: true } },
  department: { select: { id: true, name: true } },
  organization: {
    select: { id: true, name: true, slug: true, logoUrl: true },
  },
} satisfies Prisma.InvitationSelect;

async function expireStaleInvitations(organizationId: string) {
  await prisma.invitation.updateMany({
    where: {
      organizationId,
      status: "PENDING",
      expiresAt: { lt: new Date() },
    },
    data: { status: "EXPIRED" },
  });
}

export async function listOrganizationInvitations(
  userId: string,
  organizationId: string
) {
  await requireOrganizationRole(userId, organizationId, ["OWNER", "ADMIN"]);
  await expireStaleInvitations(organizationId);

  return prisma.invitation.findMany({
    where: { organizationId, status: { in: ["PENDING", "EXPIRED"] } },
    orderBy: { createdAt: "desc" },
    select: invitationSelect,
  });
}

export async function createInvitation(
  userId: string,
  input: InvitationCreateInput
) {
  const actor = await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);

  if (isPrivilegedRole(input.role) && actor.role !== "OWNER") {
    throw new AppError(
      "FORBIDDEN",
      "Only an owner can invite admins or owners"
    );
  }

  const existingMember = await prisma.organizationMember.findFirst({
    where: {
      organizationId: input.organizationId,
      user: { email: input.email },
    },
    select: { id: true },
  });

  if (existingMember) {
    throw new AppError(
      "ALREADY_MEMBER",
      "That person is already a member of this workspace"
    );
  }

  if (input.departmentId) {
    const department = await prisma.department.findFirst({
      where: { id: input.departmentId, organizationId: input.organizationId },
      select: { id: true },
    });
    if (!department) {
      throw new AppError("NOT_FOUND", "Department not found");
    }
  }

  const pending = await prisma.invitation.findFirst({
    where: {
      organizationId: input.organizationId,
      email: input.email,
      status: "PENDING",
    },
    select: invitationSelect,
  });

  if (pending) {
    if (pending.expiresAt > new Date()) {
      // Reuse a live invite so repeated clicks do not mint new tokens.
      return pending;
    }

    await prisma.invitation.update({
      where: { id: pending.id },
      data: { status: "EXPIRED" },
    });
  }

  return prisma.invitation.create({
    data: {
      organizationId: input.organizationId,
      email: input.email,
      role: input.role,
      departmentId: input.departmentId,
      invitedById: userId,
      token: randomBytes(32).toString("base64url"),
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    },
    select: invitationSelect,
  });
}

export async function revokeInvitation(
  userId: string,
  input: InvitationRevokeInput
) {
  await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);

  const invitation = await prisma.invitation.findFirst({
    where: { id: input.invitationId, organizationId: input.organizationId },
    select: { id: true, status: true },
  });

  if (!invitation) {
    throw new AppError("INVITATION_INVALID", "Invitation not found");
  }

  if (invitation.status !== "PENDING") {
    throw new AppError(
      "INVITATION_INVALID",
      "Only pending invitations can be revoked"
    );
  }

  await prisma.invitation.update({
    where: { id: invitation.id },
    data: { status: "REVOKED" },
  });

  return { revoked: true };
}

export async function getInvitationForUser(userId: string, token: string) {
  const invitation = await prisma.invitation.findUnique({
    where: { token },
    select: publicInvitationSelect,
  });

  if (!invitation) {
    throw new AppError("INVITATION_INVALID", "This invite link is not valid");
  }

  if (invitation.status === "PENDING" && invitation.expiresAt < new Date()) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    });
    throw new AppError("INVITATION_EXPIRED", "This invitation has expired");
  }

  if (invitation.status !== "PENDING") {
    throw new AppError(
      "INVITATION_INVALID",
      "This invitation has already been used or revoked"
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  return {
    invitation,
    emailMatches: user?.email === invitation.email,
  };
}

export async function acceptInvitation(userId: string, token: string) {
  const invitation = await prisma.invitation.findUnique({
    where: { token },
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      departmentId: true,
      status: true,
      expiresAt: true,
      organization: {
        select: { id: true, name: true, slug: true, logoUrl: true },
      },
    },
  });

  if (!invitation) {
    throw new AppError("INVITATION_INVALID", "This invite link is not valid");
  }

  if (invitation.status === "PENDING" && invitation.expiresAt < new Date()) {
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "EXPIRED" },
    });
    throw new AppError("INVITATION_EXPIRED", "This invitation has expired");
  }

  if (invitation.status !== "PENDING" && invitation.status !== "ACCEPTED") {
    throw new AppError(
      "INVITATION_INVALID",
      "This invitation has already been used or revoked"
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user || user.email !== invitation.email) {
    throw new AppError(
      "FORBIDDEN",
      "This invitation was sent to a different email address"
    );
  }

  const { member, alreadyMember } = await prisma.$transaction(async (tx) => {
    const existing = await tx.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: invitation.organizationId,
          userId,
        },
      },
    });

    const membership =
      existing ??
      (await tx.organizationMember.create({
        data: {
          organizationId: invitation.organizationId,
          userId,
          role: invitation.role,
          departmentId: invitation.departmentId,
        },
      }));

    if (invitation.status === "PENDING") {
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
      });
    }

    await tx.user.update({
      where: { id: userId },
      data: { activeOrganizationId: invitation.organizationId },
    });

    return { member: membership, alreadyMember: Boolean(existing) };
  });

  return {
    organization: invitation.organization,
    role: member.role,
    alreadyMember,
  };
}
