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

const password = "phase6-integration-password";
const createdEmails: string[] = [];
const createdJobIds: string[] = [];
const createdApplicationIds: string[] = [];
const createdResumeIds: string[] = [];

async function createAuthedCaller(label: string) {
  const email = `phase6-${label}-${randomUUID()}@example.com`;
  createdEmails.push(email);

  await prisma.user.create({
    data: {
      name: `Phase Six ${label}`,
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

async function inviteMember(
  caller: Awaited<ReturnType<typeof createAuthedCaller>>["caller"],
  organizationId: string,
  email: string,
  role: "OWNER" | "ADMIN" | "RECRUITER" | "INTERVIEWER"
) {
  const invite = await caller.organization.invitations.create({
    organizationId,
    email,
    role,
    departmentId: null,
  });
  return invite.invitation.token;
}

afterAll(async () => {
  if (createdApplicationIds.length > 0) {
    await prisma.applicationStatusHistory.deleteMany({
      where: { applicationId: { in: createdApplicationIds } },
    });
    await prisma.application.deleteMany({
      where: { id: { in: createdApplicationIds } },
    });
  }
  if (createdResumeIds.length > 0) {
    await prisma.resume.deleteMany({ where: { id: { in: createdResumeIds } } });
  }
  if (createdJobIds.length > 0) {
    await prisma.job.deleteMany({ where: { id: { in: createdJobIds } } });
  }
  await prisma.organization.deleteMany({
    where: { members: { some: { user: { email: { in: createdEmails } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
});

describe("applications", () => {
  it("lets a candidate apply, blocks duplicates, lists mine and lets a recruiter manage stages", async () => {
    const owner = await createAuthedCaller("owner");
    const recruiter = await createAuthedCaller("recruiter");
    const candidate = await createAuthedCaller("candidate");
    const interviewer = await createAuthedCaller("interviewer");

    const organization = await createOrganization(owner.caller, "Hiring Co");
    const token = await inviteMember(
      owner.caller,
      organization.id,
      recruiter.email,
      "RECRUITER"
    );
    await recruiter.caller.organization.invitations.accept({ token });

    const interviewerToken = await inviteMember(
      owner.caller,
      organization.id,
      interviewer.email,
      "INTERVIEWER"
    );
    await interviewer.caller.organization.invitations.accept({
      token: interviewerToken,
    });

    const job = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Senior Platform Engineer",
      description:
        "Design and operate the platform services that power our hiring products.",
      requirements: "5+ years of TypeScript and Postgres experience.",
      skills: ["TypeScript", "Postgres"],
      employmentType: "FULL_TIME",
      experienceLevel: "SENIOR",
      workMode: "REMOTE",
      location: "Berlin, Germany",
      salaryMin: 90_000,
      salaryMax: 120_000,
      salaryCurrency: "EUR",
      status: "PUBLISHED",
    });
    createdJobIds.push(job.job.id);

    // Candidate applies with a resume + cover note.
    const resume = await prisma.resume.create({
      data: {
        userId: candidate.userId,
        fileKey: `resumes/${candidate.userId}/${randomUUID()}.pdf`,
        fileName: "ada-resume.pdf",
        mimeType: "application/pdf",
        sizeBytes: 10_000,
        status: "PARSED",
        parsedText: "TypeScript, Postgres, product engineering.",
      },
    });
    createdResumeIds.push(resume.id);

    const applied = await candidate.caller.application.create({
      jobId: job.job.id,
      resumeId: resume.id,
      coverNote: "I am excited about this role.",
    });
    createdApplicationIds.push(applied.application.id);

    expect(applied.application.status).toBe("APPLIED");
    expect(applied.application.candidate.id).toBe(candidate.userId);
    expect(applied.application.job.title).toBe("Senior Platform Engineer");
    expect(applied.application.resume?.id).toBe(resume.id);
    expect(applied.application.history).toHaveLength(1);
    expect(applied.application.history[0]!.toStatus).toBe("APPLIED");

    // Duplicate application is rejected.
    await expect(
      candidate.caller.application.create({
        jobId: job.job.id,
        resumeId: resume.id,
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // Candidate can list their own applications.
    const mine = await candidate.caller.application.mine({});
    expect(mine.applications.map((a) => a.id)).toContain(applied.application.id);
    expect(mine.total).toBeGreaterThanOrEqual(1);

    // Recruiter can list org applications and see stats.
    const orgList = await recruiter.caller.application.org.list({
      organizationId: organization.id,
    });
    expect(
      orgList.applications.map((a) => a.id)
    ).toContain(applied.application.id);
    expect(orgList.viewerRole).toBe("RECRUITER");

    const stats = await recruiter.caller.application.org.stats({
      organizationId: organization.id,
    });
    expect(stats.total).toBeGreaterThanOrEqual(1);
    expect(stats.byStatus.APPLIED).toBeGreaterThanOrEqual(1);

    // Recruiter can move the application through stages.
    const screened = await recruiter.caller.application.status({
      applicationId: applied.application.id,
      status: "SCREENING",
      note: "Looks like a strong match",
    });
    expect(screened.application.status).toBe("SCREENING");
    expect(screened.application.history).toHaveLength(2);
    expect(screened.application.history[1]!.toStatus).toBe("SCREENING");
    expect(screened.application.history[1]!.actorId).toBe(recruiter.userId);

    const offered = await recruiter.caller.application.status({
      applicationId: applied.application.id,
      status: "OFFER",
    });
    expect(offered.application.status).toBe("OFFER");

    // Interviewer cannot manage another org's applications.
    const interviewerStatusError = await interviewer.caller.application.status({
      applicationId: applied.application.id,
      status: "REJECTED",
    }).catch((error) => error);
    expect(interviewerStatusError).toBeDefined();
    expect(["FORBIDDEN", "NOT_FOUND"]).toContain(interviewerStatusError.code);

    // Candidate cannot update another application's status.
    const candidateStatusError = await candidate.caller.application.status({
      applicationId: applied.application.id,
      status: "REJECTED",
    }).catch((error) => error);
    expect(candidateStatusError).toBeDefined();
    expect(["FORBIDDEN", "NOT_FOUND"]).toContain(candidateStatusError.code);

    // Cannot apply to a draft role.
    const draft = await owner.caller.job.create({
      organizationId: organization.id,
      title: "Draft Role",
      description: "A draft job description long enough to pass validation.",
      requirements: "",
      skills: [],
      employmentType: "FULL_TIME",
      experienceLevel: "MID",
      workMode: "ONSITE",
      location: "Remote",
      salaryMin: null,
      salaryMax: null,
      salaryCurrency: "USD",
      status: "DRAFT",
    });
    createdJobIds.push(draft.job.id);

    await expect(
      candidate.caller.application.create({ jobId: draft.job.id })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
