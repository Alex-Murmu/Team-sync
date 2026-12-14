import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { hashPassword } from "@team-sync/auth";
import { prisma } from "@team-sync/database";
import { afterAll, describe, expect, it } from "vitest";
import { createContext } from "../context";
import { appRouter } from "../index";

function createMockResponse(): Response {
  return {
    status() {
      return this;
    },
    setHeader() {
      return this;
    },
    cookie() {
      return this;
    },
    clearCookie() {
      return this;
    },
  } as unknown as Response;
}

function createMockRequest(): Request {
  return {
    headers: {},
    ip: "127.0.0.1",
    socket: { remoteAddress: "127.0.0.1" },
  } as unknown as Request;
}

const password = "phase4-integration-password";
const createdEmails: string[] = [];

async function createAuthedCaller(label: string) {
  const email = `phase4-${label}-${randomUUID()}@example.com`;
  createdEmails.push(email);

  await prisma.user.create({
    data: {
      name: `Phase Four ${label}`,
      email,
      passwordHash: await hashPassword(password),
    },
  });

  const res = createMockResponse();
  const caller = appRouter.createCaller({
    req: createMockRequest(),
    res,
    token: null,
    user: null,
  });

  const login = await caller.auth.login({ email, password });
  const context = await createContext({
    req: {
      headers: { cookie: `token=${login.token}` },
      ip: "127.0.0.1",
      socket: { remoteAddress: "127.0.0.1" },
    } as unknown as Parameters<typeof createContext>[0]["req"],
    res,
  } as unknown as Parameters<typeof createContext>[0]);

  return {
    caller: appRouter.createCaller(context),
    userId: login.user.id,
    email,
  };
}

afterAll(async () => {
  await prisma.organization.deleteMany({
    where: { members: { some: { user: { email: { in: createdEmails } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
});

describe("organizations", () => {
  it("creates a workspace, updates it, switches between workspaces and rejects duplicate slugs", async () => {
    const owner = await createAuthedCaller("owner");

    const created = await owner.caller.organization.create({
      name: "Acme Talent",
      logoUrl: "",
      website: "",
    });

    expect(created.organization.slug).toBe("acme-talent");
    expect(created.viewerRole).toBe("OWNER");
    expect(created.canManage).toBe(true);
    expect(created.members).toHaveLength(1);
    expect(created.members[0]).toMatchObject({
      role: "OWNER",
      userId: owner.userId,
    });

    const list = await owner.caller.organization.list();
    expect(list.organizations).toHaveLength(1);
    expect(list.organizations[0]).toMatchObject({
      id: created.organization.id,
      role: "OWNER",
      isActive: true,
      memberCount: 1,
    });

    const updated = await owner.caller.organization.update({
      organizationId: created.organization.id,
      name: "Acme Talent HQ",
      slug: "acme-hq",
      logoUrl: "https://acme.test/logo.png",
      website: "https://acme.test",
    });
    expect(updated.organization).toMatchObject({
      name: "Acme Talent HQ",
      slug: "acme-hq",
      logoUrl: "https://acme.test/logo.png",
    });

    const second = await owner.caller.organization.create({
      name: "Second Workspace",
      slug: "second-workspace",
      logoUrl: "",
      website: "",
    });
    await owner.caller.organization.switch({
      organizationId: created.organization.id,
    });

    const afterSwitch = await owner.caller.organization.list();
    expect(
      afterSwitch.organizations.find(
        (organization) => organization.id === created.organization.id
      )?.isActive
    ).toBe(true);
    expect(
      afterSwitch.organizations.find(
        (organization) => organization.id === second.organization.id
      )?.isActive
    ).toBe(false);

    await expect(
      owner.caller.organization.create({
        name: "Duplicate",
        slug: "acme-hq",
        logoUrl: "",
        website: "",
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("enforces RBAC for invitations, role changes and the last owner", async () => {
    const owner = await createAuthedCaller("owner");
    const admin = await createAuthedCaller("admin");
    const interviewer = await createAuthedCaller("interviewer");

    const created = await owner.caller.organization.create({
      name: `RBAC ${randomUUID().slice(0, 8)}`,
      logoUrl: "",
      website: "",
    });
    const organizationId = created.organization.id;

    const adminInvite = await owner.caller.organization.invitations.create({
      organizationId,
      email: admin.email,
      role: "ADMIN",
      departmentId: null,
    });

    const adminPreview = await admin.caller.organization.invitations.get({
      token: adminInvite.invitation.token,
    });
    expect(adminPreview.emailMatches).toBe(true);

    const interviewerPreview =
      await interviewer.caller.organization.invitations.get({
        token: adminInvite.invitation.token,
      });
    expect(interviewerPreview.emailMatches).toBe(false);

    await admin.caller.organization.invitations.accept({
      token: adminInvite.invitation.token,
    });

    const adminOrganizations = await admin.caller.organization.list();
    expect(adminOrganizations.organizations[0]).toMatchObject({
      id: organizationId,
      role: "ADMIN",
      isActive: true,
    });

    const interviewerInvite =
      await admin.caller.organization.invitations.create({
        organizationId,
        email: interviewer.email,
        role: "INTERVIEWER",
        departmentId: null,
      });
    await interviewer.caller.organization.invitations.accept({
      token: interviewerInvite.invitation.token,
    });

    const members = await owner.caller.organization.members.list({
      organizationId,
    });
    const ownerMember = members.members.find((member) => member.role === "OWNER");
    const interviewerMember = members.members.find(
      (member) => member.userId === interviewer.userId
    );
    expect(ownerMember).toBeDefined();
    expect(interviewerMember).toBeDefined();

    await expect(
      admin.caller.organization.members.update({
        organizationId,
        memberId: ownerMember!.id,
        role: "RECRUITER",
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      admin.caller.organization.invitations.create({
        organizationId,
        email: `phase4-outsider-${randomUUID()}@example.com`,
        role: "ADMIN",
        departmentId: null,
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const promoted = await admin.caller.organization.members.update({
      organizationId,
      memberId: interviewerMember!.id,
      role: "RECRUITER",
    });
    expect(promoted.member.role).toBe("RECRUITER");

    await expect(
      owner.caller.organization.members.update({
        organizationId,
        memberId: ownerMember!.id,
        role: "ADMIN",
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await expect(
      owner.caller.organization.members.remove({
        organizationId,
        memberId: ownerMember!.id,
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("manages departments and moves members between them", async () => {
    const owner = await createAuthedCaller("owner");
    const member = await createAuthedCaller("member");

    const created = await owner.caller.organization.create({
      name: `Departments ${randomUUID().slice(0, 8)}`,
      logoUrl: "",
      website: "",
    });
    const organizationId = created.organization.id;

    const invite = await owner.caller.organization.invitations.create({
      organizationId,
      email: member.email,
      role: "INTERVIEWER",
      departmentId: null,
    });
    await member.caller.organization.invitations.accept({
      token: invite.invitation.token,
    });

    const department = await owner.caller.organization.departments.create({
      organizationId,
      name: "Engineering",
      description: "Platform and infrastructure",
    });
    expect(department.department.name).toBe("Engineering");

    await expect(
      owner.caller.organization.departments.create({
        organizationId,
        name: "Engineering",
        description: "",
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const renamed = await owner.caller.organization.departments.update({
      organizationId,
      departmentId: department.department.id,
      name: "Platform",
      description: "Platform engineering",
    });
    expect(renamed.department.name).toBe("Platform");

    const members = await owner.caller.organization.members.list({
      organizationId,
    });
    const memberRecord = members.members.find(
      (candidate) => candidate.userId === member.userId
    );
    expect(memberRecord).toBeDefined();

    const assigned = await owner.caller.organization.members.update({
      organizationId,
      memberId: memberRecord!.id,
      departmentId: department.department.id,
    });
    expect(assigned.member.department?.name).toBe("Platform");

    await owner.caller.organization.departments.remove({
      organizationId,
      departmentId: department.department.id,
    });

    const afterDelete = await owner.caller.organization.members.list({
      organizationId,
    });
    expect(
      afterDelete.members.find(
        (candidate) => candidate.userId === member.userId
      )?.departmentId
    ).toBeNull();
  });

  it("revokes and expires invitations, and hides workspaces from outsiders", async () => {
    const owner = await createAuthedCaller("owner");
    const invitee = await createAuthedCaller("invitee");
    const outsider = await createAuthedCaller("outsider");

    const created = await owner.caller.organization.create({
      name: `Invites ${randomUUID().slice(0, 8)}`,
      logoUrl: "",
      website: "",
    });
    const organizationId = created.organization.id;

    const revokedInvite = await owner.caller.organization.invitations.create({
      organizationId,
      email: invitee.email,
      role: "INTERVIEWER",
      departmentId: null,
    });
    await owner.caller.organization.invitations.revoke({
      organizationId,
      invitationId: revokedInvite.invitation.id,
    });

    await expect(
      invitee.caller.organization.invitations.accept({
        token: revokedInvite.invitation.token,
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const expiringInvite = await owner.caller.organization.invitations.create({
      organizationId,
      email: invitee.email,
      role: "INTERVIEWER",
      departmentId: null,
    });
    await prisma.invitation.update({
      where: { id: expiringInvite.invitation.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    await expect(
      invitee.caller.organization.invitations.accept({
        token: expiringInvite.invitation.token,
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await expect(
      outsider.caller.organization.get({ organizationId })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await expect(
      outsider.caller.organization.members.list({ organizationId })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
