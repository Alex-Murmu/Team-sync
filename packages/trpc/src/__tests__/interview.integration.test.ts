import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { hashPassword } from "@team-sync/auth";
import { prisma } from "@team-sync/database";
import {
  evaluateInterviewSession,
  markInterviewComplete,
} from "@team-sync/interviews";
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

const password = "phase3-integration-password";
const createdEmails: string[] = [];

async function createAuthedCaller() {
  const email = `phase3-${randomUUID()}@example.com`;
  createdEmails.push(email);

  await prisma.user.create({
    data: {
      name: "Phase Three Tester",
      email,
      passwordHash: await hashPassword(password),
      role: "CANDIDATE",
      desiredRole: "Senior Backend Engineer",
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
  };
}

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
});

describe("mock interviews", () => {
  it("runs the full lifecycle: create, start, answer, follow-up, evaluate, report", async () => {
    const { caller, userId } = await createAuthedCaller();

    const created = await caller.interview.create({
      targetRole: "Senior Backend Engineer",
      difficulty: "MEDIUM",
      techStack: ["TypeScript", "PostgreSQL"],
      durationMinutes: 20,
      questionCount: 4,
      resumeId: null,
      context: "Focus on distributed systems.",
    });

    const id = created.interview.id;
    expect(created.interview.status).toBe("DRAFT");
    expect(created.interview.questions).toHaveLength(4);
    expect(created.interview.questions[0]?.prompt.length).toBeGreaterThan(10);

    const list = await caller.interview.list();
    expect(list.interviews).toHaveLength(1);
    expect(list.interviews[0]).toMatchObject({
      id,
      status: "DRAFT",
      answered: 0,
      questionTotal: 4,
    });

    const regenerated = await caller.interview.regenerate({ id });
    expect(regenerated.interview.status).toBe("DRAFT");
    expect(regenerated.interview.questions).toHaveLength(4);

    const started = await caller.interview.start({ id });
    expect(started.interview.status).toBe("IN_PROGRESS");
    expect(started.interview.startedAt).toBeTruthy();

    const [first] = started.interview.questions;
    expect(first).toBeDefined();

    const firstAnswer = await caller.interview.answer({
      id,
      questionId: first!.id,
      answer:
        "In my last role I built a TypeScript service backed by PostgreSQL. It served 2 million requests per day and I cut p95 latency by 40%. The main trade-off was caching consistency versus read speed, and I chose short-lived caches with explicit invalidation.",
    });
    expect(firstAnswer.question.answeredAt).toBeTruthy();
    expect(firstAnswer.question.answer).toContain("TypeScript");

    // Re-read because the first answer may have inserted a follow-up and
    // shifted the positions of later questions.
    const afterFirst = await caller.interview.get({ id });
    const secondBase = afterFirst.interview.questions.filter(
      (question) => !question.isFollowUp
    )[1];
    expect(secondBase).toBeDefined();

    // A thin answer must produce exactly one adjacent follow-up.
    const thinAnswer = await caller.interview.answer({
      id,
      questionId: secondBase!.id,
      answer: "I used it a lot.",
    });
    expect(thinAnswer.followUp).not.toBeNull();
    expect(thinAnswer.followUp).toMatchObject({
      isFollowUp: true,
      sourceQuestionId: secondBase!.id,
      position: secondBase!.position + 1,
    });

    const followUpAnswer = await caller.interview.answer({
      id,
      questionId: thinAnswer.followUp!.id,
      answer:
        "At my previous company I introduced a queue between the API and workers. It absorbed traffic spikes, reduced failed jobs by 90%, and gave us retries with idempotency keys.",
    });
    expect(followUpAnswer.followUp).toBeNull();

    const inProgress = await caller.interview.get({ id });
    const followUpCount = inProgress.interview.questions.filter(
      (question) => question.isFollowUp
    ).length;
    expect(inProgress.interview.questions).toHaveLength(4 + followUpCount);
    expect(
      inProgress.interview.questions.filter((question) => question.answeredAt)
    ).toHaveLength(3);

    const completed = await markInterviewComplete(userId, id);
    expect(completed.status).toBe("EVALUATING");

    const evaluation = await evaluateInterviewSession(id);
    expect(evaluation.status).toBe("EVALUATED");
    expect(evaluation.overallScore).toBeGreaterThan(0);

    // Evaluation is idempotent, which keeps worker retries safe.
    const repeated = await evaluateInterviewSession(id);
    expect(repeated.overallScore).toBe(evaluation.overallScore);

    const report = await caller.interview.get({ id });
    expect(report.interview.status).toBe("EVALUATED");
    expect(report.interview.overallScore).toBe(evaluation.overallScore);
    expect(report.interview.summary).toBeTruthy();
    expect(report.interview.evaluatedAt).toBeTruthy();
    expect(report.interview.strengths.length).toBeGreaterThan(0);
    expect(report.interview.improvements.length).toBeGreaterThan(0);

    const scored = report.interview.questions.filter(
      (question) => question.score !== null
    );
    expect(scored).toHaveLength(3);
    for (const question of scored) {
      expect(question.technical).not.toBeNull();
      expect(question.clarity).not.toBeNull();
      expect(question.depth).not.toBeNull();
      expect(question.feedback).toBeTruthy();
    }

    const stats = await caller.interview.stats();
    expect(stats.stats.completed).toBe(1);
    expect(stats.stats.averageScore).toBe(evaluation.overallScore);
    expect(stats.stats.bestScore).toBe(evaluation.overallScore);
    expect(stats.stats.latest?.id).toBe(id);

    const evaluatedList = await caller.interview.list();
    expect(evaluatedList.interviews[0]).toMatchObject({
      id,
      status: "EVALUATED",
      answered: 3,
      questionTotal: inProgress.interview.questions.length,
      overallScore: evaluation.overallScore,
    });

    await caller.interview.delete({ id });
    const empty = await caller.interview.list();
    expect(empty.interviews).toHaveLength(0);
  });

  it("caps follow-ups at three per session", async () => {
    const { caller } = await createAuthedCaller();

    const created = await caller.interview.create({
      targetRole: "Frontend Engineer",
      difficulty: "EASY",
      techStack: ["React"],
      durationMinutes: 15,
      questionCount: 4,
      resumeId: null,
      context: "",
    });
    const id = created.interview.id;

    const started = await caller.interview.start({ id });
    const baseQuestions = started.interview.questions;

    let followUps = 0;
    for (const question of baseQuestions) {
      const result = await caller.interview.answer({
        id,
        questionId: question.id,
        answer: "Short.",
      });
      if (result.followUp) followUps += 1;
    }

    expect(followUps).toBe(3);

    const detail = await caller.interview.get({ id });
    const followUpRows = detail.interview.questions.filter(
      (question) => question.isFollowUp
    );
    expect(followUpRows).toHaveLength(3);
    for (const followUp of followUpRows) {
      const source = detail.interview.questions.find(
        (question) => question.id === followUp.sourceQuestionId
      );
      expect(source).toBeDefined();
      expect(followUp.position).toBe(source!.position + 1);
    }

    await caller.interview.delete({ id });
  });

  it("enforces ownership and interview state", async () => {
    const owner = await createAuthedCaller();
    const stranger = await createAuthedCaller();

    const created = await owner.caller.interview.create({
      targetRole: "Platform Engineer",
      difficulty: "HARD",
      techStack: [],
      durationMinutes: 30,
      questionCount: 3,
      resumeId: null,
      context: "",
    });
    const id = created.interview.id;
    const question = created.interview.questions[0]!;

    await expect(stranger.caller.interview.get({ id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      stranger.caller.interview.start({ id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      stranger.caller.interview.delete({ id })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    // Answers are rejected before the interview starts.
    await expect(
      owner.caller.interview.answer({
        id,
        questionId: question.id,
        answer: "Premature answer",
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await owner.caller.interview.start({ id });

    // Questions cannot be regenerated once the timer has started.
    await expect(
      owner.caller.interview.regenerate({ id })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    // Finishing without any answers is rejected.
    await expect(
      owner.caller.interview.complete({ id })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await owner.caller.interview.delete({ id });
    await expect(owner.caller.interview.get({ id })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
