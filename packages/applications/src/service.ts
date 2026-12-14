import {
  embedText,
  toVectorLiteral,
} from "@team-sync/ai";
import { prisma, query, type Prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import {
  requireMembership,
  requireOrganizationRole,
} from "@team-sync/organizations";
import type {
  ApplicationCreateInput,
  ApplicationListInput,
  ApplicationRecord,
  ApplicationStatusUpdateInput,
} from "@team-sync/types";

/** Owners, admins and recruiters can manage applications for their org. */
export const APPLICATION_MANAGER_ROLES = [
  "OWNER",
  "ADMIN",
  "RECRUITER",
] as const;

const APPLICATION_STATUSES = [
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
] as const;

export const applicationSelect = {
  id: true,
  jobId: true,
  candidateId: true,
  resumeId: true,
  coverNote: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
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
  resume: {
    select: {
      id: true,
      fileName: true,
      status: true,
    },
  },
  history: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      actorId: true,
      note: true,
      createdAt: true,
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },
} satisfies Prisma.ApplicationSelect;

function applicationStatusOrder(status: string): number {
  return APPLICATION_STATUSES.indexOf(status as (typeof APPLICATION_STATUSES)[number]);
}

/** One application per (job, candidate) — duplicates are rejected. */
export async function createApplication(
  candidateId: string,
  input: ApplicationCreateInput
) {
  const job = await prisma.job.findUnique({
    where: { id: input.jobId },
    select: {
      id: true,
      status: true,
      organizationId: true,
    },
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  if (job.status !== "PUBLISHED") {
    throw new AppError(
      "FORBIDDEN",
      "Applications are only open for published roles"
    );
  }

  const existing = await prisma.application.findUnique({
    where: { jobId_candidateId: { jobId: input.jobId, candidateId } },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "CONFLICT",
      "You have already applied to this role"
    );
  }

  const application = await prisma.application.create({
    data: {
      jobId: input.jobId,
      candidateId,
      resumeId: input.resumeId ?? null,
      coverNote: input.coverNote,
      status: "APPLIED",
      history: {
        create: {
          toStatus: "APPLIED",
          actorId: candidateId,
          note: "Application submitted",
        },
      },
    },
    select: applicationSelect,
  });

  return { application };
}

export async function listMyApplications(
  candidateId: string,
  input: ApplicationListInput
) {
  const where: Prisma.ApplicationWhereInput = { candidateId };

  if (input.jobId) where.jobId = input.jobId;
  if (input.status) where.status = input.status;

  const [applications, total] = await Promise.all([
    prisma.application.findMany({
      where,
      select: applicationSelect,
      orderBy: { updatedAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.application.count({ where }),
  ]);

  return {
    applications,
    total,
    page: input.page,
    pageSize: input.pageSize,
    totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
  };
}

export async function getApplication(
  viewerId: string,
  applicationId: string
): Promise<{ application: ApplicationRecord; viewerCanManage: boolean }> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: applicationSelect,
  });

  if (!application) {
    throw new AppError("NOT_FOUND", "Application not found");
  }

  const isCandidate = application.candidateId === viewerId;
  let viewerCanManage = false;

  if (!isCandidate) {
    // Only org managers may view another user's application.
    await requireOrganizationRole(
      viewerId,
      application.job.organizationId,
      [...APPLICATION_MANAGER_ROLES]
    );
    viewerCanManage = true;
  }

  return { application, viewerCanManage };
}

export async function listOrganizationApplications(
  userId: string,
  organizationId: string,
  input: ApplicationListInput
) {
  const membership = await requireMembership(userId, organizationId);
  const canManage = APPLICATION_MANAGER_ROLES.includes(
    membership.role as (typeof APPLICATION_MANAGER_ROLES)[number]
  );

  if (!canManage) {
    throw new AppError(
      "FORBIDDEN",
      "Only hiring team members can view org applications"
    );
  }

  const where: Prisma.ApplicationWhereInput = {
    job: { organizationId },
  };

  if (input.jobId) where.jobId = input.jobId;
  if (input.status) where.status = input.status;
  if (input.q) {
    where.OR = [
      { job: { title: { contains: input.q, mode: "insensitive" } } },
      { candidate: { name: { contains: input.q, mode: "insensitive" } } },
      { candidate: { email: { contains: input.q, mode: "insensitive" } } },
    ];
  }

  const orderBy: Prisma.ApplicationOrderByWithRelationInput[] =
    input.sort === "status"
      ? [{ status: "asc" }, { updatedAt: "desc" }]
      : [{ updatedAt: "desc" }];

  const [applications, total] = await Promise.all([
    prisma.application.findMany({
      where,
      select: applicationSelect,
      orderBy,
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    prisma.application.count({ where }),
  ]);

  return {
    applications,
    total,
    page: input.page,
    pageSize: input.pageSize,
    totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
    viewerRole: membership.role,
  };
}

export async function updateApplicationStatus(
  userId: string,
  input: ApplicationStatusUpdateInput
) {
  const application = await prisma.application.findUnique({
    where: { id: input.applicationId },
    select: {
      id: true,
      status: true,
      job: { select: { organizationId: true } },
    },
  });

  if (!application) {
    throw new AppError("NOT_FOUND", "Application not found");
  }

  await requireOrganizationRole(
    userId,
    application.job.organizationId,
    [...APPLICATION_MANAGER_ROLES]
  );

  if (application.status === input.status) {
    throw new AppError(
      "BAD_REQUEST",
      "Application is already in that stage"
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.applicationStatusHistory.create({
      data: {
        applicationId: input.applicationId,
        fromStatus: application.status,
        toStatus: input.status,
        actorId: userId,
        note: input.note || undefined,
      },
    });

    return await tx.application.update({
      where: { id: input.applicationId },
      data: { status: input.status },
      select: applicationSelect,
    });
  });

  return { application: updated };
}

export async function applicationStats(
  userId: string,
  organizationId: string
) {
  await requireMembership(userId, organizationId);

  const [total, byStatus, recent] = await Promise.all([
    prisma.application.count({
      where: { job: { organizationId } },
    }),
    prisma.application.groupBy({
      by: ["status"],
      where: { job: { organizationId } },
      _count: { id: true },
    }),
    prisma.application.findMany({
      where: { job: { organizationId } },
      select: {
        id: true,
        status: true,
        createdAt: true,
        job: { select: { id: true, title: true, slug: true } },
        candidate: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const counts: Record<string, number> = {};
  for (const entry of byStatus) {
    counts[entry.status] = entry._count.id;
  }

  return {
    total,
    byStatus: counts,
    recent,
  };
}

export async function recommendJobs(
  candidateId: string,
  input: { limit?: number }
) {
  const limit = input.limit ?? 10;

  // Get the candidate's primary resume
  const resume = await prisma.resume.findFirst({
    where: { userId: candidateId, isPrimary: true },
    select: { id: true, parsedText: true, parsedJson: true },
  });

  // Get the candidate's skills from the UserSkill table
  const userSkills = await prisma.userSkill.findMany({
    where: { userId: candidateId },
    select: { name: true },
  });

  const candidateSkills = userSkills.map((s) => s.name);

  // If no resume and no skills, return popular published jobs
  if (!resume && candidateSkills.length === 0) {
    const jobs = await prisma.job.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        organization: {
          select: { id: true, name: true },
        },
        skills: true,
        employmentType: true,
        experienceLevel: true,
        workMode: true,
        location: true,
        salaryMin: true,
        salaryMax: true,
        salaryCurrency: true,
        publishedAt: true,
      },
    });

    return {
      recommendations: jobs.map((job) => ({
        job,
        score: 0,
        reason: "Popular role",
      })),
    };
  }

  // Build a search text from resume + skills
  const searchText = [
    resume?.parsedText ?? "",
    candidateSkills.join(", "),
  ]
    .filter(Boolean)
    .join(" ");

  const vector = toVectorLiteral(embedText(searchText));

  // Use pgvector cosine similarity against job document chunks
  const similarJobs = await query<{
    id: string;
    title: string;
    slug: string;
    similarity: string;
  }>(
    `SELECT DISTINCT j.id, j.title, j.slug,
            1 - (c.embedding <=> $1::vector) AS similarity
       FROM document_chunks c
       JOIN jobs j ON j.id = c.owner_id AND c.owner_type = 'JOB'
      WHERE j.status = 'PUBLISHED'
        AND c.embedding IS NOT NULL
      ORDER BY c.embedding <=> $1::vector
      LIMIT $2`,
    [vector, limit]
  );

  // Fetch full job details for matched jobs
  const matchedJobIds = similarJobs.rows.map((r) => r.id);
  const jobs = await prisma.job.findMany({
    where: { id: { in: matchedJobIds } },
    select: {
      id: true,
      title: true,
      slug: true,
      organization: {
        select: { id: true, name: true },
      },
      skills: true,
      employmentType: true,
      experienceLevel: true,
      workMode: true,
      location: true,
      salaryMin: true,
      salaryMax: true,
      salaryCurrency: true,
      publishedAt: true,
    },
  });

  const similarityMap = new Map(
    similarJobs.rows.map((r) => [r.id, Number(r.similarity)])
  );

  const recommendations = jobs
    .map((job) => ({
      job,
      score: similarityMap.get(job.id) ?? 0,
      reason: "Skills match your profile",
    }))
    .sort((a, b) => b.score - a.score);

  return { recommendations };
}

export async function analyzeSkillGap(
  candidateId: string,
  jobId: string
) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: {
      id: true,
      title: true,
      skills: true,
      description: true,
      requirements: true,
    },
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const userSkills = await prisma.userSkill.findMany({
    where: { userId: candidateId },
    select: { name: true, level: true },
  });

  const candidateSkillNames = new Set(
    userSkills.map((s) => s.name.toLowerCase())
  );

  const requiredSkills = job.skills.map((s) => s.toLowerCase());
  const matchedSkills = requiredSkills.filter((s) => candidateSkillNames.has(s));
  const missingSkills = requiredSkills.filter((s) => !candidateSkillNames.has(s));

  const matchPercentage =
    requiredSkills.length > 0
      ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
      : 100;

  return {
    job: {
      id: job.id,
      title: job.title,
      skills: job.skills,
    },
    matchPercentage,
    matchedSkills,
    missingSkills,
    totalRequired: requiredSkills.length,
    candidateSkills: userSkills.map((s) => ({ name: s.name, level: s.level })),
  };
}

export async function recruiterAnalytics(
  userId: string,
  organizationId: string
) {
  await requireMembership(userId, organizationId);

  const [totalApps, byStatus, byJob, funnel, avgScore, recentHires] =
    await Promise.all([
      prisma.application.count({
        where: { job: { organizationId } },
      }),
      prisma.application.groupBy({
        by: ["status"],
        where: { job: { organizationId } },
        _count: { id: true },
      }),
      prisma.application.groupBy({
        by: ["jobId"],
        where: { job: { organizationId } },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 5,
      }),
      prisma.application.findMany({
        where: {
          job: { organizationId },
          status: { in: ["HIRED", "REJECTED"] },
        },
        select: {
          id: true,
          status: true,
          createdAt: true,
          history: {
            orderBy: { createdAt: "asc" },
            where: { toStatus: "HIRED" },
            take: 1,
          },
        },
      }),
      prisma.interviewSession.aggregate({
        where: {
          user: { organizationMemberships: { some: { organizationId } } },
          status: "EVALUATED",
        },
        _avg: { overallScore: true },
      }),
      prisma.application.findMany({
        where: { job: { organizationId }, status: "HIRED" },
        orderBy: { updatedAt: "desc" },
        take: 5,
        select: {
          id: true,
          candidate: { select: { name: true, email: true } },
          job: { select: { title: true } },
          updatedAt: true,
        },
      }),
    ]);

  const statusCounts: Record<string, number> = {};
  for (const entry of byStatus) {
    statusCounts[entry.status] = entry._count.id;
  }

  const topJobs = byJob.map((entry) => ({
    jobId: entry.jobId,
    applications: entry._count.id,
  }));

  // Calculate average time to hire (days from applied to hired)
  let totalDays = 0;
  let hireCount = 0;
  for (const app of funnel) {
    if (app.status === "HIRED" && app.history.length > 0) {
      const appliedAt = new Date(app.createdAt).getTime();
      const hiredAt = new Date(app.history[0]!.createdAt).getTime();
      totalDays += (hiredAt - appliedAt) / (1000 * 60 * 60 * 24);
      hireCount += 1;
    }
  }
  const avgTimeToHire = hireCount > 0 ? Math.round(totalDays / hireCount) : null;

  const avgAIScore =
    avgScore._avg.overallScore === null
      ? null
      : Math.round(avgScore._avg.overallScore);

  return {
    totalApplications: totalApps,
    byStatus: statusCounts,
    topJobs,
    funnel: {
      applied: statusCounts["APPLIED"] ?? 0,
      screening: statusCounts["SCREENING"] ?? 0,
      interviewing: statusCounts["INTERVIEW"] ?? 0,
      offer: statusCounts["OFFER"] ?? 0,
      hired: statusCounts["HIRED"] ?? 0,
      rejected: statusCounts["REJECTED"] ?? 0,
    },
    avgTimeToHire,
    avgAIScore,
    recentHires,
  };
}
