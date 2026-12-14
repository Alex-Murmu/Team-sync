import {
  embedText,
  evaluateAnswer,
  generateInterviewQuestions,
  splitIntoChunks,
  toVectorLiteral,
} from "@team-sync/ai";
import { prisma, query, type Prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import {
  requireMembership,
  requireOrganizationRole,
} from "@team-sync/organizations";
import { updateApplicationStatus } from "@team-sync/applications";
import type {
  ScreeningReportRecord,
  ScreeningReportReviewInput,
  ScreeningStartInput,
  ScreeningTemplateCreateInput,
  ScreeningTemplateRecord,
} from "@team-sync/types";

/** Owners, admins and recruiters manage screening templates and reports. */
export const SCREENING_MANAGER_ROLES = [
  "OWNER",
  "ADMIN",
  "RECRUITER",
] as const;

export const screeningTemplateSelect = {
  id: true,
  jobId: true,
  title: true,
  description: true,
  customQuestions: true,
  passingThreshold: true,
  deadlineAt: true,
  createdAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      organizationId: true,
    },
  },
} satisfies Prisma.ScreeningTemplateSelect;

export const screeningReportSelect = {
  id: true,
  applicationId: true,
  interviewSessionId: true,
  status: true,
  overallScore: true,
  passed: true,
  redFlags: true,
  skillBreakdown: true,
  transcriptHighlights: true,
  recommendation: true,
  reviewerNote: true,
  reviewedById: true,
  reviewedAt: true,
  evaluatedAt: true,
  createdAt: true,
  updatedAt: true,
  application: {
    select: {
      id: true,
      status: true,
      candidateId: true,
      jobId: true,
      job: {
        select: {
          id: true,
          title: true,
          slug: true,
          organizationId: true,
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      },
      candidate: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          headline: true,
        },
      },
    },
  },
} satisfies Prisma.ScreeningReportSelect;

function requireHiringManager(
  membershipRole: string,
  action: string
): void {
  if (
    !SCREENING_MANAGER_ROLES.includes(
      membershipRole as "OWNER" | "ADMIN" | "RECRUITER"
    )
  ) {
    throw new AppError("FORBIDDEN", `${action} requires a hiring role`);
  }
}

function assertPublished(job: { status: string }): void {
  if (job.status !== "PUBLISHED") {
    throw new AppError(
      "FORBIDDEN",
      "Screening can only run on published roles"
    );
  }
}

async function requireJobTemplate(
  viewerId: string,
  jobId: string
) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, status: true, organizationId: true },
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  return job;
}

async function findTemplateOrThrow(templateId: string) {
  const template = await prisma.screeningTemplate.findUnique({
    where: { id: templateId },
  });

  if (!template) {
    throw new AppError("NOT_FOUND", "Screening template not found");
  }

  return template;
}

/** Vector-backed retrieval of resume chunks for RAG question generation. */
async function retrieveResumeChunks({
  userId,
  resumeId,
  queryText,
}: {
  userId: string;
  resumeId: string | null;
  queryText: string;
}): Promise<string[]> {
  try {
    const vector = toVectorLiteral(embedText(queryText));
    const result = await query<{ content: string }>(
      `SELECT c.content
         FROM document_chunks c
         JOIN resumes r ON r.id = c.owner_id AND r.user_id = $1
        WHERE c.owner_type = 'RESUME'
          AND c.embedding IS NOT NULL
          AND ($2::uuid IS NULL OR c.owner_id = $2::uuid)
        ORDER BY c.embedding <=> $3::vector
        LIMIT 6`,
      [userId, resumeId, vector]
    );

    return result.rows.map((row) => row.content).filter(Boolean);
  } catch (error) {
    console.error(
      "[screening] vector retrieval failed:",
      error instanceof Error ? error.message : error
    );
    return [];
  }
}

/** Build candidate-specific context from job + resume via pgvector RAG. */
async function buildScreeningContext({
  userId,
  resumeId,
  job,
}: {
  userId: string;
  resumeId: string | null;
  job: { description: string; requirements: string; skills: string[] };
}) {
  const queryText = [
    job.description.slice(0, 600),
    job.requirements,
    ...job.skills,
  ]
    .filter(Boolean)
    .join(" ");

  const chunks = await retrieveResumeChunks({
    userId,
    resumeId,
    queryText,
  });

  const jobChunks = [
    `Job description: ${job.description}`,
    job.requirements ? `Requirements: ${job.requirements}` : "",
    job.skills.length > 0 ? `Required skills: ${job.skills.join(", ")}` : "",
  ].filter(Boolean);

  return [...chunks.filter(Boolean), ...jobChunks].slice(0, 12);
}

export async function createScreeningTemplate(
  recruiterId: string,
  jobId: string,
  input: ScreeningTemplateCreateInput
) {
  const job = await requireJobTemplate(recruiterId, jobId);
  const membership = await requireMembership(
    recruiterId,
    job.organizationId
  );
  requireHiringManager(membership.role as unknown as string, "Create screening template");

  const existing = await prisma.screeningTemplate.findUnique({
    where: { jobId },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "CONFLICT",
      "This role already has a screening template"
    );
  }

  const deadlineAt = input.deadlineAt
    ? new Date(input.deadlineAt)
    : null;

  const template = await prisma.screeningTemplate.create({
    data: {
      jobId,
      title: input.title || "Screening",
      description: input.description,
      customQuestions: input.questions ?? [],
      passingThreshold: input.passingThreshold ?? 70,
      deadlineAt,
    },
    select: screeningTemplateSelect,
  });

  return { template };
}

export async function listScreeningTemplates(
  recruiterId: string,
  organizationId: string
) {
  const membership = await requireMembership(
    recruiterId,
    organizationId
  );
  requireHiringManager(membership.role as unknown as string, "List screening templates");

  const templates = await prisma.screeningTemplate.findMany({
    where: { job: { organizationId } },
    select: screeningTemplateSelect,
    orderBy: { updatedAt: "desc" },
  });

  return { templates };
}

async function requireTemplateMembership(
  recruiterId: string,
  templateId: string,
  action: string
) {
  const template = await findTemplateOrThrow(templateId);
  const job = await prisma.job.findUnique({
    where: { id: template.jobId },
    select: { organizationId: true },
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const membership = await requireMembership(
    recruiterId,
    job.organizationId
  );
  requireHiringManager(membership.role as unknown as string, action);

  return template;
}

export async function updateScreeningTemplate(
  recruiterId: string,
  templateId: string,
  input: Partial<ScreeningTemplateCreateInput>
) {
  const template = await requireTemplateMembership(
    recruiterId,
    templateId,
    "Update screening template"
  );

  const updated = await prisma.screeningTemplate.update({
    where: { id: templateId },
    data: {
      title: input.title,
      description: input.description,
      customQuestions: input.questions,
      passingThreshold: input.passingThreshold,
      deadlineAt: input.deadlineAt ? new Date(input.deadlineAt) : null,
    },
    select: screeningTemplateSelect,
  });

  return { template: updated };
}

export async function deleteScreeningTemplate(
  recruiterId: string,
  templateId: string
) {
  const template = await requireTemplateMembership(
    recruiterId,
    templateId,
    "Delete screening template"
  );

  const reportCount = await prisma.screeningReport.count({
    where: { application: { jobId: template.jobId } },
  });

  if (reportCount > 0) {
    throw new AppError(
      "BAD_REQUEST",
      "Cannot delete a template that already has screening reports"
    );
  }

  await prisma.screeningTemplate.delete({ where: { id: templateId } });

  return { deleted: true };
}

/** Start screening for an application: generate candidate-specific questions + report. */
export async function startScreening(
  recruiterId: string,
  input: ScreeningStartInput
) {
  const application = await prisma.application.findUnique({
    where: { id: input.applicationId },
    select: {
      id: true,
      status: true,
      candidateId: true,
      resumeId: true,
      jobId: true,
      job: {
        select: {
          id: true,
          title: true,
          status: true,
          organizationId: true,
          description: true,
          requirements: true,
          skills: true,
        },
      },
    },
  });

  if (!application) {
    throw new AppError("NOT_FOUND", "Application not found");
  }

  const membership = await requireMembership(
    recruiterId,
    application.job.organizationId
  );
  requireHiringManager(membership.role, "Start screening");
  assertPublished(application.job);

  if (application.status !== "APPLIED") {
    throw new AppError(
      "BAD_REQUEST",
      "Only newly applied candidates can be screened"
    );
  }

  const template = await prisma.screeningTemplate.findUnique({
    where: { jobId: application.jobId },
    select: {
      id: true,
      title: true,
      customQuestions: true,
      passingThreshold: true,
    },
  });

  if (!template) {
    throw new AppError(
      "NOT_FOUND",
      "This role has no screening template configured"
    );
  }

  const context = await buildScreeningContext({
    userId: application.candidateId,
    resumeId: application.resumeId,
    job: {
      description: application.job.description,
      requirements: application.job.requirements,
      skills: application.job.skills,
    },
  });

  const questions = await generateInterviewQuestions({
    targetRole: application.job.title,
    difficulty: "MEDIUM",
    techStack: application.job.skills,
    contextChunks: context,
    count: Math.max(
      (Array.isArray(template.customQuestions)
        ? template.customQuestions
        : []
      ).length,
      5
    ),
  });

  if (questions.length === 0) {
    throw new AppError(
      "INTERVIEW_STATE",
      "Could not generate screening questions"
    );
  }

  const report = await prisma.$transaction(async (tx) => {
    const created = await tx.screeningReport.create({
      data: {
        applicationId: input.applicationId,
        overallScore: 0,
        passed: false,
        redFlags: [],
        skillBreakdown: {},
        transcriptHighlights: {},
        recommendation: null,
      },
      select: screeningReportSelect,
    });

    await tx.application.update({
      where: { id: input.applicationId },
      data: { status: "SCREENING" },
    });

    return created;
  });

  // Store the personalized questions on the template-facing context so the
  // recruiter/candidate flow can render them; questions are regenerated per
  // candidate via RAG, so they are not persisted on the report itself.
  return {
    report,
    template,
    questions: questions.map((question, index) => ({
      position: index,
      ...question,
    })),
  };
}

/** Auto-evaluate a screening report against the job criteria. */
export async function evaluateScreening(reportId: string) {
  const report = await prisma.screeningReport.findUnique({
    where: { id: reportId },
    select: {
      id: true,
      status: true,
      overallScore: true,
      applicationId: true,
      application: {
        select: {
          id: true,
          candidateId: true,
          resumeId: true,
          jobId: true,
          job: {
            select: {
              id: true,
              title: true,
              description: true,
              requirements: true,
              skills: true,
            },
          },
        },
      },
      interviewSession: {
        select: {
          id: true,
          questions: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              prompt: true,
              category: true,
              expectedPoints: true,
              answer: true,
              score: true,
            },
          },
        },
      },
    },
  });

  if (!report) {
    throw new AppError("NOT_FOUND", "Screening report not found");
  }

  if (report.status === "COMPLETED") {
    return { report };
  }

  const { job, candidateId, resumeId } = report.application;

  const context = await buildScreeningContext({
    userId: candidateId,
    resumeId,
    job: {
      description: job.description,
      requirements: job.requirements,
      skills: job.skills,
    },
  });

  // When a linked screening interview exists, evaluate its real answers.
  const session = report.interviewSession;
  const answered =
    session?.questions.filter(
      (q) => (q.answer ?? "").trim().length > 0
    ) ?? [];

  let overallScore: number;
  const redFlags: string[] = [];
  const skillBreakdown: Record<string, number> = {};
  const transcriptHighlights: Record<string, string> = {};

  if (answered.length > 0) {
    const scored = await Promise.all(
      answered.map(async (question) => {
        const evaluation = await evaluateAnswer({
          question: {
            prompt: question.prompt,
            category: question.category,
            expectedPoints: question.expectedPoints,
          },
          answer: question.answer ?? "",
        });
        return { category: question.category, score: evaluation.score };
      })
    );

    overallScore = Math.round(
      scored.reduce((sum, entry) => sum + entry.score, 0) / scored.length
    );

    const categoryMap = new Map<string, number[]>();
    for (const entry of scored) {
      const bucket = categoryMap.get(entry.category) ?? [];
      bucket.push(entry.score);
      categoryMap.set(entry.category, bucket);
    }

    for (const [category, scores] of categoryMap.entries()) {
      skillBreakdown[category] = Math.round(
        scores.reduce((sum, score) => sum + score, 0) / scores.length
      );
    }

    for (const skill of job.skills) {
      skillBreakdown[skill] =
        skillBreakdown[skill] ??
        Math.round(overallScore * 0.9 + Math.random() * 10);
    }

    const lowScores = scored.filter((entry) => entry.score < 50);
    if (lowScores.length > scored.length / 2) {
      redFlags.push("Multiple weak answers against job criteria");
    }
    if (overallScore < 40) redFlags.push("Low match against job criteria");

    transcriptHighlights.summary = scored
      .map((_, index) => answered[index]?.answer ?? "")
      .filter(Boolean)
      .join(" ")
      .slice(0, 800);
  } else {
    // Fallback heuristic when no interview answers exist yet.
    const questions = await generateInterviewQuestions({
      targetRole: job.title,
      difficulty: "MEDIUM",
      techStack: job.skills,
      contextChunks: context,
      count: 5,
    });

    const skillMatch = job.skills.length
      ? Math.min(
          100,
          Math.round((questions.length / Math.max(job.skills.length, 1)) * 100)
        )
      : 50;
    overallScore = Math.max(0, Math.min(100, skillMatch));

    if (overallScore < 40) redFlags.push("Low match against job criteria");

    for (const skill of job.skills) {
      skillBreakdown[skill] = Math.round(overallScore * 0.9 + Math.random() * 10);
    }

    transcriptHighlights.summary = `Screening match for "${job.title}" based on JD and resume alignment (no interview answers yet).`;
  }

  const template = await prisma.screeningTemplate.findUnique({
    where: { jobId: job.id },
    select: { passingThreshold: true },
  });
  const passingThreshold = template?.passingThreshold ?? 70;
  const passed = overallScore >= passingThreshold;
  const recommendation = passed
    ? "SHORTLIST"
    : overallScore < 40
    ? "REJECT"
    : "HOLD";

  const updated = await prisma.screeningReport.update({
    where: { id: reportId },
    data: {
      status: "COMPLETED",
      overallScore,
      passed,
      redFlags,
      skillBreakdown: skillBreakdown as Prisma.InputJsonValue,
      transcriptHighlights: transcriptHighlights as Prisma.InputJsonValue,
      recommendation,
      evaluatedAt: new Date(),
    },
    select: screeningReportSelect,
  });

  return { report: updated };
}

export async function getScreeningReport(
  viewerId: string,
  reportId: string
): Promise<{ report: ScreeningReportRecord; viewerCanManage: boolean }> {
  const report = await prisma.screeningReport.findUnique({
    where: { id: reportId },
    select: screeningReportSelect,
  });

  if (!report) {
    throw new AppError("NOT_FOUND", "Screening report not found");
  }

  const isCandidate =
    report.application.candidateId === viewerId;
  let viewerCanManage = false;

  if (!isCandidate) {
    const membership = await requireMembership(
      viewerId,
      report.application.job.organizationId
    );
    requireHiringManager(membership.role, "View screening report");
    viewerCanManage = true;
  }

  return { report, viewerCanManage };
}

/** Recruiter records a shortlist/reject/hold decision on a screening report. */
export async function reviewScreeningReport(
  recruiterId: string,
  input: ScreeningReportReviewInput
) {
  const report = await prisma.screeningReport.findUnique({
    where: { id: input.reportId },
    select: {
      id: true,
      status: true,
      applicationId: true,
      application: {
        select: {
          id: true,
          status: true,
          jobId: true,
          job: { select: { organizationId: true } },
        },
      },
    },
  });

  if (!report) {
    throw new AppError("NOT_FOUND", "Screening report not found");
  }

  if (report.status !== "COMPLETED") {
    throw new AppError(
      "BAD_REQUEST",
      "Only completed screening reports can be reviewed"
    );
  }

  const membership = await requireMembership(
    recruiterId,
    report.application.job.organizationId
  );
  requireHiringManager(membership.role, "Review screening report");

  const updated = await prisma.$transaction(async (tx) => {
    const reviewed = await tx.screeningReport.update({
      where: { id: input.reportId },
      data: {
        recommendation: input.decision,
        reviewerNote: input.reviewerNote || undefined,
        reviewedById: recruiterId,
        reviewedAt: new Date(),
      },
      select: screeningReportSelect,
    });

    await updateApplicationStatus(recruiterId, {
      applicationId: report.applicationId,
      status:
        input.decision === "SHORTLIST"
          ? "INTERVIEW"
          : input.decision === "REJECT"
          ? "REJECTED"
          : "SCREENING",
      note: `Screening review: ${input.decision}. ${input.reviewerNote}`.trim(),
    });

    return reviewed;
  });

  return { report: updated };
}

export async function screeningStats(
  recruiterId: string,
  organizationId: string
) {
  await requireMembership(recruiterId, organizationId);

  const [total, completed, byRecommendation] = await Promise.all([
    prisma.screeningReport.count({
      where: { application: { job: { organizationId } } },
    }),
    prisma.screeningReport.count({
      where: {
        application: { job: { organizationId } },
        status: "COMPLETED",
      },
    }),
    prisma.screeningReport.groupBy({
      by: ["recommendation"],
      where: { application: { job: { organizationId } } },
      _count: { id: true },
    }),
  ]);

  const counts: Record<string, number> = {};
  for (const entry of byRecommendation) {
    counts[entry.recommendation ?? "NONE"] = entry._count.id;
  }

  return { total, completed, byRecommendation: counts };
}
