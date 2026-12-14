import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { hashPassword } from "@team-sync/auth";
import { prisma, query } from "@team-sync/database";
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

const password = "phase5-integration-password";
const createdEmails: string[] = [];
const createdJobIds: string[] = [];

async function createAuthedCaller(label: string) {
  const email = `phase5-${label}-${randomUUID()}@example.com`;
  createdEmails.push(email);

  await prisma.user.create({
    data: {
      name: `Phase Five ${label}`,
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

function publicCaller() {
  return appRouter.createCaller({
    req: createMockRequest(),
    res: createMockResponse(),
    token: null,
    user: null,
  });
}

function listInput(overrides: Record<string, unknown> = {}) {
  return {
    q: "",
    location: "",
    skills: [],
    organization: "",
    sort: "recent" as const,
    page: 1,
    pageSize: 12,
    ...overrides,
  };
}

async function createOrganization(
  caller: Awaited<ReturnType<typeof createAuthedCaller>>["caller"],
  label: string
) {
  const created = await caller.organization.create({
    name: `${label} ${randomUUID().slice(0, 8)}`,
    logoUrl: "",
    website: "",
  });

  return created.organization;
}

afterAll(async () => {
  if (createdJobIds.length > 0) {
    await query(
      `DELETE FROM document_chunks
       WHERE owner_type = 'JOB' AND owner_id = ANY($1::uuid[])`,
      [createdJobIds]
    );
  }

  await prisma.organization.deleteMany({
    where: { members: { some: { user: { email: { in: createdEmails } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
});

describe("jobs", () => {
  it("creates drafts, publishes them and exposes them through public discovery", async () => {
    const owner = await createAuthedCaller("owner");
    const organization = await createOrganization(owner.caller, "Jobs Board");

    const created = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Senior Platform Engineer",
      description:
        "Design and operate the platform services that power our hiring products.",
      requirements: "5+ years of TypeScript and Postgres experience.",
      skills: ["TypeScript", "Postgres", "kubernetes", "typescript"],
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      workMode: "REMOTE",
      location: "Berlin, Germany",
      salaryMin: 90_000,
      salaryMax: 120_000,
      salaryCurrency: "EUR",
      status: "DRAFT",
    });
    createdJobIds.push(created.job.id);

    expect(created.job.slug).toBe("senior-platform-engineer");
    expect(created.job.skills).toEqual(["TypeScript", "Postgres", "kubernetes"]);
    expect(created.job.status).toBe("DRAFT");

    const draftList = await publicCaller().job.list(listInput());
    expect(
      draftList.jobs.find((job) => job.id === created.job.id)
    ).toBeUndefined();

    await expect(
      publicCaller().job.getBySlug({ slug: created.job.slug })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await owner.caller.job.update({
      ...created.job,
      jobId: created.job.id,
      organizationId: organization.id,
      status: "PUBLISHED",
    });

    const publicList = await publicCaller().job.list(listInput());
    expect(
      publicList.jobs.find((job) => job.id === created.job.id)?.title
    ).toBe("Senior Platform Engineer");

    const detail = await publicCaller().job.getBySlug({
      slug: created.job.slug,
    });
    expect(detail.job).toMatchObject({
      title: "Senior Platform Engineer",
      salaryMin: 90_000,
      salaryMax: 120_000,
      salaryCurrency: "EUR",
      workMode: "REMOTE",
      organization: { id: organization.id },
    });
    expect(detail.saved).toBe(false);
    expect(detail.job.views).toBe(1);

    const embedded = await query<{ count: string }>(
      `SELECT count(*)::text AS count FROM document_chunks
       WHERE owner_type = 'JOB' AND owner_id = $1::uuid`,
      [created.job.id]
    );
    expect(Number(embedded.rows[0]?.count)).toBeGreaterThan(0);
  });

  it("filters by keyword, location, mode, level, salary and skills", async () => {
    const owner = await createAuthedCaller("filters");
    const organization = await createOrganization(
      owner.caller,
      "Filter Workspace"
    );

    const backend = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Backend Engineer",
      description:
        "Build distributed systems and APIs for high-volume hiring workflows.",
      requirements: "Strong Node.js and PostgreSQL background.",
      skills: ["Node.js", "PostgreSQL"],
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      workMode: "HYBRID",
      location: "London, UK",
      salaryMin: 70_000,
      salaryMax: 95_000,
      salaryCurrency: "GBP",
      status: "PUBLISHED",
    });
    createdJobIds.push(backend.job.id);

    const intern = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Design Intern",
      description:
        "Support the product design team with research and interface explorations.",
      requirements: "A portfolio of interface work.",
      skills: ["Figma"],
      employmentType: "INTERNSHIP",
      experienceLevel: "ENTRY",
      workMode: "ONSITE",
      location: "Paris, France",
      salaryMin: 20_000,
      salaryMax: 30_000,
      salaryCurrency: "EUR",
      status: "PUBLISHED",
    });
    createdJobIds.push(intern.job.id);

    const scoped = { organization: organization.name };

    const byKeyword = await publicCaller().job.list(
      listInput({ ...scoped, q: "distributed systems" })
    );
    expect(byKeyword.jobs.map((job) => job.id)).toEqual([backend.job.id]);

    const byLocation = await publicCaller().job.list(
      listInput({ ...scoped, location: "london" })
    );
    expect(byLocation.jobs.map((job) => job.id)).toEqual([backend.job.id]);

    const byMode = await publicCaller().job.list(
      listInput({ ...scoped, workMode: "ONSITE" })
    );
    expect(byMode.jobs.map((job) => job.id)).toEqual([intern.job.id]);

    const byLevel = await publicCaller().job.list(
      listInput({ ...scoped, experienceLevel: "ENTRY" })
    );
    expect(byLevel.jobs.map((job) => job.id)).toEqual([intern.job.id]);

    const byType = await publicCaller().job.list(
      listInput({ ...scoped, employmentType: "INTERNSHIP" })
    );
    expect(byType.jobs.map((job) => job.id)).toEqual([intern.job.id]);

    const bySalary = await publicCaller().job.list(
      listInput({ ...scoped, salaryMin: 80_000 })
    );
    expect(bySalary.jobs.map((job) => job.id)).toEqual([backend.job.id]);

    const bySkill = await publicCaller().job.list(
      listInput({ ...scoped, skills: ["Typescript", "Figma"] })
    );
    expect(bySkill.jobs).toHaveLength(0);

    const byTwoSkills = await publicCaller().job.list(
      listInput({ ...scoped, skills: ["Node.js", "PostgreSQL"] })
    );
    expect(byTwoSkills.jobs.map((job) => job.id)).toEqual([backend.job.id]);

    const byOrg = await publicCaller().job.list(
      listInput({ organization: organization.name })
    );
    expect(byOrg.jobs).toHaveLength(2);

    const bySalarySort = await publicCaller().job.list(
      listInput({ sort: "salary", organization: organization.name })
    );
    expect(bySalarySort.jobs.map((job) => job.id)).toEqual([
      backend.job.id,
      intern.job.id,
    ]);
  });

  it("keeps slugs unique when titles repeat", async () => {
    const owner = await createAuthedCaller("slug");
    const organization = await createOrganization(owner.caller, "Slug Workspace");

    const base = {
      organizationId: organization.id,
      description:
        "A detailed job description long enough to satisfy validation rules.",
      requirements: "",
      skills: [],
      employmentType: "FULL_TIME" as const,
      experienceLevel: "MID" as const,
      workMode: "ONSITE" as const,
      location: "Remote",
      salaryMin: null,
      salaryMax: null,
      salaryCurrency: "USD",
      status: "PUBLISHED" as const,
    };

    const first = await owner.caller.job.create({
      ...base,
      title: "Product Designer",
    });
    const second = await owner.caller.job.create({
      ...base,
      title: "Product Designer",
    });
    createdJobIds.push(first.job.id, second.job.id);

    expect(first.job.slug).toBe("product-designer");
    expect(second.job.slug).toBe("product-designer-2");
  });

  it("enforces recruiter RBAC, organization scoping and status changes", async () => {
    const owner = await createAuthedCaller("owner");
    const recruiter = await createAuthedCaller("recruiter");
    const interviewer = await createAuthedCaller("interviewer");
    const outsider = await createAuthedCaller("outsider");

    const organization = await createOrganization(owner.caller, "RBAC Jobs");
    const otherOrganization = await createOrganization(
      outsider.caller,
      "Other Jobs"
    );

    for (const member of [recruiter, interviewer]) {
      const invite = await owner.caller.organization.invitations.create({
        organizationId: organization.id,
        email: member.email,
        role: member.userId === recruiter.userId ? "RECRUITER" : "INTERVIEWER",
        departmentId: null,
      });
      await member.caller.organization.invitations.accept({
        token: invite.invitation.token,
      });
    }

    const draftInput = {
      organizationId: organization.id,
      title: "Technical Recruiter",
      description:
        "Own full-cycle recruiting for engineering roles across the company.",
      requirements: "Two years of technical recruiting experience.",
      skills: ["Sourcing"],
      employmentType: "FULL_TIME" as const,
      experienceLevel: "MID" as const,
      workMode: "HYBRID" as const,
      location: "Amsterdam",
      salaryMin: 55_000,
      salaryMax: 70_000,
      salaryCurrency: "EUR",
      status: "DRAFT" as const,
    };

    await expect(
      interviewer.caller.job.create(draftInput)
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const created = await recruiter.caller.job.create(draftInput);
    createdJobIds.push(created.job.id);

    const managed = await recruiter.caller.job.manage.list({
      organizationId: organization.id,
    });
    expect(managed.canManage).toBe(true);
    expect(managed.jobs.map((job) => job.id)).toContain(created.job.id);

    await expect(
      outsider.caller.job.manage.list({ organizationId: organization.id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await expect(
      outsider.caller.job.manage.get({ jobId: created.job.id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await expect(
      recruiter.caller.job.update({
        ...draftInput,
        jobId: created.job.id,
        organizationId: otherOrganization.id,
        status: "PUBLISHED",
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const published = await recruiter.caller.job.status({
      jobId: created.job.id,
      status: "PUBLISHED",
    });
    expect(published.job.status).toBe("PUBLISHED");

    const closed = await recruiter.caller.job.status({
      jobId: created.job.id,
      status: "CLOSED",
    });
    expect(closed.job.status).toBe("CLOSED");
    expect(closed.job.closedAt).not.toBeNull();

    const publicList = await publicCaller().job.list(listInput());
    expect(
      publicList.jobs.find((job) => job.id === created.job.id)
    ).toBeUndefined();

    await expect(
      publicCaller().job.getBySlug({ slug: created.job.slug })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await recruiter.caller.job.delete({ jobId: created.job.id });

    const afterDelete = await recruiter.caller.job.manage.list({
      organizationId: organization.id,
    });
    expect(afterDelete.jobs.map((job) => job.id)).not.toContain(created.job.id);
  });

  it("toggles saved jobs and returns them newest first", async () => {
    const owner = await createAuthedCaller("saved-owner");
    const candidate = await createAuthedCaller("candidate");
    const organization = await createOrganization(owner.caller, "Saved Jobs");

    const published = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Frontend Engineer",
      description:
        "Build accessible interfaces with React and the team's design system.",
      requirements: "Strong TypeScript and CSS skills.",
      skills: ["React", "TypeScript"],
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      workMode: "REMOTE",
      location: "Remote (EU)",
      salaryMin: 60_000,
      salaryMax: 80_000,
      salaryCurrency: "EUR",
      status: "PUBLISHED",
    });
    const draft = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Hidden Draft Role",
      description:
        "This role is still a draft and must never be bookmarkable by candidates.",
      requirements: "",
      skills: [],
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      workMode: "ONSITE",
      location: "Madrid",
      salaryMin: null,
      salaryMax: null,
      salaryCurrency: "EUR",
      status: "DRAFT",
    });
    createdJobIds.push(published.job.id, draft.job.id);

    const saved = await candidate.caller.job.saved.toggle({
      jobId: published.job.id,
    });
    expect(saved.saved).toBe(true);

    const ids = await candidate.caller.job.saved.ids();
    expect(ids.jobIds).toContain(published.job.id);

    const list = await candidate.caller.job.saved.list();
    expect(list.jobs[0]).toMatchObject({
      id: published.job.id,
      title: "Frontend Engineer",
    });
    expect("savedAt" in list.jobs[0]!).toBe(true);

    const withSaved = await candidate.caller.job.getBySlug({
      slug: published.job.slug,
    });
    expect(withSaved.saved).toBe(true);

    await expect(
      candidate.caller.job.saved.toggle({ jobId: draft.job.id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const removed = await candidate.caller.job.saved.toggle({
      jobId: published.job.id,
    });
    expect(removed.saved).toBe(false);

    const empty = await candidate.caller.job.saved.list();
    expect(empty.jobs).toHaveLength(0);

    const republished = await owner.caller.job.status({
      jobId: draft.job.id,
      status: "PUBLISHED",
    });
    await candidate.caller.job.saved.toggle({ jobId: republished.job.id });
    await owner.caller.job.status({
      jobId: republished.job.id,
      status: "DRAFT",
    });

    const afterUnpublish = await candidate.caller.job.saved.list();
    expect(afterUnpublish.jobs).toHaveLength(0);
  });
});
