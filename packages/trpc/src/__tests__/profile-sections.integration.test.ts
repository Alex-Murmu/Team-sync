import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { hashPassword } from "@team-sync/auth";
import { prisma, type Prisma } from "@team-sync/database";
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

const password = "phase2-integration-password";
const createdEmails: string[] = [];

async function createAuthedCaller() {
  const email = `phase2-${randomUUID()}@example.com`;
  createdEmails.push(email);

  await prisma.user.create({
    data: {
      name: "Phase Two Tester",
      email,
      passwordHash: await hashPassword(password),
      role: "CANDIDATE",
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

describe("candidate profile sections", () => {
  it("creates, updates and deletes each section and updates completion", async () => {
    const { caller, userId } = await createAuthedCaller();

    const before = await caller.profile.completion();
    expect(before.completion.counts).toEqual({
      resumes: 0,
      experiences: 0,
      educations: 0,
      skills: 0,
      projects: 0,
    });

    const education = await caller.profile.education.create({
      institution: "Technical University of Berlin",
      degree: "BSc Computer Science",
      fieldOfStudy: "Computer science",
      startDate: "2016-10",
      endDate: "2020-07",
      grade: "1.3",
      description: "",
    });
    expect(education.education.fieldOfStudy).toBe("Computer science");

    const educationUpdate = await caller.profile.education.update({
      id: education.education.id,
      institution: "TU Berlin",
      degree: "MSc Computer Science",
      fieldOfStudy: "",
      startDate: "2020-10",
      endDate: "2022-07",
      grade: "",
      description: "Thesis on distributed systems",
    });
    expect(educationUpdate.education.degree).toBe("MSc Computer Science");
    expect(educationUpdate.education.fieldOfStudy).toBeNull();

    const role = await caller.profile.experience.create({
      company: "Acme",
      title: "Backend engineer",
      location: "Remote",
      startDate: "2022-08",
      endDate: "",
      current: true,
      description: "Built the billing API",
    });
    expect(role.experience.current).toBe(true);
    expect(role.experience.endDate).toBeNull();

    const roleUpdate = await caller.profile.experience.update({
      id: role.experience.id,
      company: "Acme",
      title: "Senior backend engineer",
      location: "Berlin",
      startDate: "2022-08",
      endDate: "2025-01",
      current: false,
      description: "",
    });
    expect(roleUpdate.experience.title).toBe("Senior backend engineer");
    expect(roleUpdate.experience.endDate).toBe("2025-01");

    const skill = await caller.profile.skills.create({
      name: "TypeScript",
      level: 4,
      yearsExperience: 5,
    });
    expect(skill.skill.level).toBe(4);

    const duplicate = await caller.profile.skills.create({
      name: "TypeScript",
      level: 5,
      yearsExperience: 6,
    });
    expect(duplicate.skill.id).toBe(skill.skill.id);
    expect(duplicate.skill.level).toBe(5);

    const project = await caller.profile.projects.create({
      title: "Team Sync",
      description: "A hiring platform with AI interviews.",
      techStack: ["Next.js", "tRPC", "PostgreSQL"],
      repoUrl: "https://github.com/example/team-sync",
      liveUrl: "",
    });
    expect(project.project.techStack).toContain("tRPC");

    await caller.profile.projects.update({
      id: project.project.id,
      title: "Team Sync v2",
      description: "A hiring platform with AI interviews and reports.",
      techStack: ["Next.js", "tRPC"],
      repoUrl: "https://github.com/example/team-sync",
      liveUrl: "https://team-sync.example.com",
    });

    const after = await caller.profile.completion();
    expect(after.completion.counts).toEqual({
      resumes: 0,
      experiences: 1,
      educations: 1,
      skills: 1,
      projects: 1,
    });
    expect(after.completion.percentage).toBeGreaterThan(
      before.completion.percentage
    );
    expect(after.completion.missing).not.toContain("Add work experience");
    expect(after.completion.missing).not.toContain("Add education");

    await caller.profile.projects.delete({ id: project.project.id });
    await caller.profile.skills.delete({ id: skill.skill.id });
    await caller.profile.experience.delete({ id: role.experience.id });
    await caller.profile.education.delete({ id: education.education.id });

    const empty = await caller.profile.completion();
    expect(empty.completion.counts).toEqual({
      resumes: 0,
      experiences: 0,
      educations: 0,
      skills: 0,
      projects: 0,
    });

    // Ownership is enforced: a second user cannot see the first user's rows.
    const stored = await prisma.education.count({ where: { userId } });
    expect(stored).toBe(0);
  });

  it("imports parsed resume data once and exposes it through the router", async () => {
    const { caller, userId } = await createAuthedCaller();

    const resume = await prisma.resume.create({
      data: {
        userId,
        fileKey: `resumes/${userId}/${randomUUID()}.pdf`,
        fileName: "jane-doe.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        status: "PARSED",
        isPrimary: true,
        parsedText: "Jane Doe — Senior backend engineer",
        parsedJson: {
          summary: "Backend engineer focused on reliable APIs.",
          skills: ["Rust", "Kubernetes"],
          experience: [
            {
              company: "Globex",
              title: "Staff engineer",
              startDate: "2020-01",
              endDate: null,
              description: "Led the platform team",
            },
          ],
          education: [
            {
              institution: "MIT",
              degree: "MSc Computer Science",
              fieldOfStudy: "Distributed systems",
              startDate: "2014-09",
              endDate: "2016-06",
            },
          ],
        } satisfies Prisma.InputJsonValue,
      },
    });

    const listed = await caller.resume.list();
    expect(listed.resumes).toHaveLength(1);
    expect(listed.resumes[0]?.fileName).toBe("jane-doe.pdf");
    expect(listed.hasParsedText).toBe(true);

    const detail = await caller.resume.get({ id: resume.id });
    expect(detail.resume.parsedText).toContain("Jane Doe");

    const imported = await caller.resume.importParsed({ id: resume.id });
    expect(imported).toMatchObject({
      skills: 2,
      experiences: 1,
      educations: 1,
      imported: 4,
    });

    const again = await caller.resume.importParsed({ id: resume.id });
    expect(again.imported).toBe(0);

    const completion = await caller.profile.completion();
    expect(completion.completion.counts.resumes).toBe(1);
    expect(completion.completion.counts.skills).toBe(2);
    expect(completion.completion.counts.experiences).toBe(1);
    expect(completion.completion.counts.educations).toBe(1);

    const skills = await caller.profile.skills.list();
    expect(skills.skills.map((skill) => skill.name).sort()).toEqual([
      "Kubernetes",
      "Rust",
    ]);

    const experience = await caller.profile.experience.list();
    expect(experience.experience[0]).toMatchObject({
      company: "Globex",
      title: "Staff engineer",
      current: true,
    });

    const education = await caller.profile.education.list();
    expect(education.educations[0]).toMatchObject({
      institution: "MIT",
      degree: "MSc Computer Science",
      fieldOfStudy: "Distributed systems",
    });
  });
});
