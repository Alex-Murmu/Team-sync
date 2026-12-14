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

const password = "phase7-integration-password";
const createdEmails: string[] = [];
const createdJobIds: string[] = [];
const createdApplicationIds: string[] = [];
const createdTemplateIds: string[] = [];
const createdReportIds: string[] = [];

async function createAuthedCaller(label: string) {
  const email = `phase7-${label}-${globalThis.crypto.randomUUID()}@example.com`;
  createdEmails.push(email);

  await prisma.user.create({
    data: {
      name: `Phase Seven ${label}`,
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
    name: `${label} ${globalThis.crypto.randomUUID().slice(0, 8)}`,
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
  if (createdReportIds.length > 0) {
    await prisma.screeningReport.deleteMany({
      where: { id: { in: createdReportIds } },
    });
  }
  if (createdTemplateIds.length > 0) {
    await prisma.screeningTemplate.deleteMany({
      where: { id: { in: createdTemplateIds } },
    });
  }
  if (createdApplicationIds.length > 0) {
    await prisma.application.deleteMany({
      where: { id: { in: createdApplicationIds } },
    });
  }
  if (createdJobIds.length > 0) {
    await prisma.job.deleteMany({ where: { id: { in: createdJobIds } } });
  }
  await prisma.organization.deleteMany({
    where: { members: { some: { user: { email: { in: createdEmails } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
});

describe("screening", () => {
  it("lets a recruiter attach a template, start screening, evaluate and review", async () => {
    const owner = await createAuthedCaller("owner");
    const recruiter = await createAuthedCaller("recruiter");
    const candidate = await createAuthedCaller("candidate");
    const interviewer = await createAuthedCaller("interviewer");

    const organization = await createOrganization(owner.caller, "Screening Co");
    const recruiterToken = await inviteMember(
      owner.caller,
      organization.id,
      recruiter.email,
      "RECRUITER"
    );
    await recruiter.caller.organization.invitations.accept({ token: recruiterToken });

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

    // Recruiter attaches a screening template to the job.
    const template = await recruiter.caller.screening.create({
      jobId: job.job.id,
      title: "Senior Engineering Screening",
      description: "Screening for senior platform engineers.",
      questions: ["Explain a production incident you handled."],
      passingThreshold: 70,
    });
    createdTemplateIds.push(template.template.id);

    expect(template.template.jobId).toBe(job.job.id);
    expect(template.template.passingThreshold).toBe(70);

    // Candidate applies.
    const application = await candidate.caller.application.create({
      jobId: job.job.id,
      coverNote: "I am excited about this role.",
    });
    createdApplicationIds.push(application.application.id);

    // Recruiter starts screening -> generates candidate-specific questions.
    const started = await recruiter.caller.screening.start({
      applicationId: application.application.id,
    });
    expect(started.report.status).toBe("PENDING");
    expect(started.template.title).toBe("Senior Engineering Screening");
    expect(started.questions.length).toBeGreaterThan(0);

    // Application moved to SCREENING.
    const appAfterStart = await prisma.application.findUnique({
      where: { id: application.application.id },
      select: { status: true },
    });
    expect(appAfterStart?.status).toBe("SCREENING");

    // Interviewer cannot start screening (not a hiring role).
    await expect(
      interviewer.caller.screening.start({
        applicationId: application.application.id,
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Create a linked interview session + answers so evaluation has data.
    const interview = (await candidate.caller.interview.create({
      targetRole: "Senior Platform Engineer",
      difficulty: "MEDIUM",
      techStack: ["TypeScript", "Postgres"],
      durationMinutes: 30,
      questionCount: 3,
    })).interview;

    await candidate.caller.interview.start({ id: interview.id });
    const session = (await candidate.caller.interview.get({ id: interview.id })).interview;
    const firstQuestion = session.questions[0]!;
    await candidate.caller.interview.answer({
      id: interview.id,
      questionId: firstQuestion.id,
      answer: "I handled a database outage by failing over to the replica and investigating the slow query.",
    });
    const secondQuestion = session.questions[1]!;
    await candidate.caller.interview.answer({
      id: interview.id,
      questionId: secondQuestion.id,
      answer: "I use TypeScript strict mode and write tests for critical paths.",
    });

    // Link the interview to the screening report directly via prisma (the
    // start flow would do this in a fuller integration).
    await prisma.screeningReport.update({
      where: { applicationId: application.application.id },
      data: { interviewSessionId: interview.id },
    });

    // Recruiter evaluates the screening report.
    const evaluated = await recruiter.caller.screening.evaluate({
      reportId: (await prisma.screeningReport.findUnique({
        where: { applicationId: application.application.id },
        select: { id: true },
      }))!.id,
    });
    createdReportIds.push(evaluated.report.id);

    expect(["COMPLETED"]).toContain(evaluated.report.status);
    expect(evaluated.report.overallScore).toBeGreaterThanOrEqual(0);
    expect(evaluated.report.overallScore).toBeLessThanOrEqual(100);

    // Recruiter reviews and shortlists.
    const reviewed = await recruiter.caller.screening.report.review({
      reportId: evaluated.report.id,
      decision: "SHORTLIST",
      reviewerNote: "Strong candidate, move to interview round.",
    });
    expect(reviewed.report.recommendation).toBe("SHORTLIST");
    expect(reviewed.report.reviewerNote).toContain("Strong candidate");

    // Application moved to INTERVIEW.
    const appAfterReview = await prisma.application.findUnique({
      where: { id: application.application.id },
      select: { status: true },
    });
    expect(appAfterReview?.status).toBe("INTERVIEW");

    // Interviewer cannot review (not a hiring role).
    const interviewerReviewError = await interviewer.caller.screening.report.review({
      reportId: evaluated.report.id,
      decision: "REJECT",
      reviewerNote: "",
    }).catch((error) => error);
    expect(interviewerReviewError).toBeDefined();
    expect(["FORBIDDEN", "NOT_FOUND"]).toContain(interviewerReviewError.code);

    // Candidate cannot review.
    const candidateReviewError = await candidate.caller.screening.report.review({
      reportId: evaluated.report.id,
      decision: "REJECT",
      reviewerNote: "",
    }).catch((error) => error);
    expect(candidateReviewError).toBeDefined();
    expect(["FORBIDDEN", "NOT_FOUND"]).toContain(candidateReviewError.code);

    // Candidate can view their own report.
    const mine = await candidate.caller.screening.report.get({
      reportId: evaluated.report.id,
    });
    expect(mine.report.applicationId).toBe(application.application.id);
    expect(mine.viewerCanManage).toBe(false);
  });
});
