import { randomUUID } from "node:crypto";
import {
  OrganizationRole,
  prisma,
  type Prisma,
} from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import type {
  OrganizationCreateInput,
  OrganizationDetail,
  OrganizationMemberRecord,
  OrganizationSummary,
  OrganizationUpdateInput,
} from "@team-sync/types";

export const ALL_ORGANIZATION_ROLES: OrganizationRole[] = [
  "OWNER",
  "ADMIN",
  "RECRUITER",
  "INTERVIEWER",
];

export const memberInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      headline: true,
    },
  },
  department: { select: { id: true, name: true } },
} satisfies Prisma.OrganizationMemberInclude;

const ROLE_RANK: Record<OrganizationRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  RECRUITER: 2,
  INTERVIEWER: 1,
};

export const ORGANIZATION_ROLE_RANK = ROLE_RANK;

export function isPrivilegedRole(role: OrganizationRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/** Membership lookup that hides organizations the caller does not belong to. */
export async function requireMembership(
  userId: string,
  organizationId: string
): Promise<OrganizationMemberRecord> {
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    include: memberInclude,
  });

  if (!membership) {
    throw new AppError("NOT_FOUND", "Organization not found");
  }

  return membership;
}

/** Reusable RBAC check shared by every organization service. */
export async function requireOrganizationRole(
  userId: string,
  organizationId: string,
  allowed: OrganizationRole[] = ALL_ORGANIZATION_ROLES
): Promise<OrganizationMemberRecord> {
  const membership = await requireMembership(userId, organizationId);

  if (!allowed.includes(membership.role)) {
    throw new AppError(
      "FORBIDDEN",
      "You do not have permission to perform this action"
    );
  }

  return membership;
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

  return base.length >= 2 ? base : `workspace-${randomUUID().slice(0, 8)}`;
}

async function availableSlug(base: string): Promise<string> {
  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const slug = attempt === 1 ? base : `${base.slice(0, 50)}-${attempt}`;
    const existing = await prisma.organization.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!existing) return slug;
  }

  return `${base.slice(0, 40)}-${randomUUID().slice(0, 8)}`;
}

export async function listOrganizations(
  userId: string
): Promise<OrganizationSummary[]> {
  const [user, memberships] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { activeOrganizationId: true },
    }),
    prisma.organizationMember.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: {
        role: true,
        createdAt: true,
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            website: true,
            createdAt: true,
            _count: {
              select: {
                members: true,
                departments: true,
                invitations: { where: { status: "PENDING" } },
              },
            },
          },
        },
      },
    }),
  ]);

  return memberships.map(({ organization, role, createdAt }) => ({
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    logoUrl: organization.logoUrl,
    website: organization.website,
    createdAt: organization.createdAt,
    role,
    joinedAt: createdAt,
    memberCount: organization._count.members,
    departmentCount: organization._count.departments,
    pendingInvitations: organization._count.invitations,
    isActive: organization.id === user?.activeOrganizationId,
  }));
}

export async function getOrganization(
  userId: string,
  organizationId: string
): Promise<OrganizationDetail> {
  const membership = await requireMembership(userId, organizationId);
  const canManage = isPrivilegedRole(membership.role);

  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      website: true,
      createdAt: true,
      updatedAt: true,
      createdBy: { select: { name: true, email: true } },
      members: {
        include: memberInclude,
        orderBy: { createdAt: "asc" },
      },
      departments: {
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          createdAt: true,
          _count: { select: { members: true } },
        },
      },
      invitations: {
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          token: true,
          expiresAt: true,
          createdAt: true,
          invitedBy: { select: { name: true } },
          department: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!organization) {
    throw new AppError("NOT_FOUND", "Organization not found");
  }

  const members = [...organization.members].sort(
    (left, right) =>
      ROLE_RANK[right.role] - ROLE_RANK[left.role] ||
      left.createdAt.getTime() - right.createdAt.getTime()
  );

  return {
    organization: {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      logoUrl: organization.logoUrl,
      website: organization.website,
      createdAt: organization.createdAt,
      updatedAt: organization.updatedAt,
      createdBy: organization.createdBy,
    },
    viewerRole: membership.role,
    canManage,
    members,
    departments: organization.departments,
    invitations: canManage ? organization.invitations : [],
  };
}

export async function createOrganization(
  userId: string,
  input: OrganizationCreateInput
) {
  const requestedSlug = input.slug?.trim();

  if (requestedSlug) {
    const existing = await prisma.organization.findUnique({
      where: { slug: requestedSlug },
      select: { id: true },
    });
    if (existing) {
      throw new AppError("SLUG_TAKEN", "That workspace URL is already taken");
    }
  }

  const slug = requestedSlug ?? (await availableSlug(slugify(input.name)));

  const organization = await prisma.$transaction(async (tx) => {
    const created = await tx.organization.create({
      data: {
        name: input.name,
        slug,
        logoUrl: input.logoUrl.trim() || null,
        website: input.website.trim() || null,
        createdById: userId,
        members: {
          create: { userId, role: "OWNER" },
        },
      },
      select: { id: true },
    });

    await tx.user.update({
      where: { id: userId },
      data: { activeOrganizationId: created.id },
    });

    return created;
  });

  return getOrganization(userId, organization.id);
}

export async function updateOrganization(
  userId: string,
  input: OrganizationUpdateInput
) {
  await requireOrganizationRole(userId, input.organizationId, [
    "OWNER",
    "ADMIN",
  ]);

  const slugOwner = await prisma.organization.findUnique({
    where: { slug: input.slug },
    select: { id: true },
  });
  if (slugOwner && slugOwner.id !== input.organizationId) {
    throw new AppError("SLUG_TAKEN", "That workspace URL is already taken");
  }

  try {
    await prisma.organization.update({
      where: { id: input.organizationId },
      data: {
        name: input.name,
        slug: input.slug,
        logoUrl: input.logoUrl.trim() || null,
        website: input.website.trim() || null,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("SLUG_TAKEN", "That workspace URL is already taken");
    }
    throw error;
  }

  return getOrganization(userId, input.organizationId);
}

export async function switchOrganization(
  userId: string,
  organizationId: string
) {
  await requireMembership(userId, organizationId);

  await prisma.user.update({
    where: { id: userId },
    data: { activeOrganizationId: organizationId },
  });

  return { organizationId };
}

export async function verifyOrganization(
  userId: string,
  organizationId: string,
  verified: boolean
) {
  const membership = await requireMembership(userId, organizationId);
  if (membership.role !== "OWNER") {
    throw new AppError("FORBIDDEN", "Only owners can verify organizations");
  }

  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data: {
      isVerified: verified,
      verifiedAt: verified ? new Date() : null,
    },
    select: {
      id: true,
      name: true,
      isVerified: true,
      verifiedAt: true,
    },
  });

  return { organization };
}

