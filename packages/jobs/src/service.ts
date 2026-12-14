import { randomUUID } from "node:crypto";
import {
  embedText,
  splitIntoChunks,
  toVectorLiteral,
} from "@team-sync/ai";
import { prisma, query, type Prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import {
  requireMembership,
  requireOrganizationRole,
} from "@team-sync/organizations";
import type {
  JobCreateInput,
  JobListInput,
  JobListResult,
  JobStatus,
  JobUpdateInput,
  PublicJob,
} from "@team-sync/types";

/** Owners, admins and recruiters can manage the job board. */
export const JOB_MANAGER_ROLES = ["OWNER", "ADMIN", "RECRUITER"] as const;

const MAX_JOB_CHUNKS = 24;

export const publicJobSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  requirements: true,
  skills: true,
  employmentType: true,
  experienceLevel: true,
  workMode: true,
  location: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  status: true,
  views: true,
  publishedAt: true,
  createdAt: true,
  organization: {
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      website: true,
    },
  },
} satisfies Prisma.JobSelect;

export const jobCardSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  skills: true,
  employmentType: true,
  experienceLevel: true,
  workMode: true,
  location: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  publishedAt: true,
  organization: {
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
    },
  },
} satisfies Prisma.JobSelect;

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return base.length >= 2 ? base : `role-${randomUUID().slice(0, 8)}`;
}

/** Job slugs are public URLs, so they must stay unique across organizations. */
async function availableJobSlug(title: string): Promise<string> {
  const base = slugify(title);

  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const slug = attempt === 1 ? base : `${base.slice(0, 55)}-${attempt}`;
    const existing = await prisma.job.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!existing) return slug;
  }

  return `${base.slice(0, 50)}-${randomUUID().slice(0, 8)}`;
}

function normalizeSkills(skills: string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of skills) {
    const skill = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    const key = skill.toLowerCase();
    if (skill.length === 0 || seen.has(key)) continue;
    seen.add(key);
    normalized.push(skill);
  }

  return normalized.slice(0, 30);
}

/**
 * Refresh the pgvector chunks used for JD/candidate matching. Failure here
 * must never block publishing a role, so callers swallow errors.
 */
async function syncJobChunks(job: {
  id: string;
  title: string;
  description: string;
  requirements: string;
  skills: string[];
}): Promise<void> {
  await query(
    `DELETE FROM document_chunks WHERE owner_type = 'JOB' AND owner_id = $1::uuid`,
    [job.id]
  );

  const text = [
    job.title,
    job.skills.length > 0 ? `Skills: ${job.skills.join(", ")}` : "",
    job.description,
    job.requirements,
  ]
    .filter(Boolean)
    .join("\n\n");

  const chunks = splitIntoChunks(text, { size: 1200, overlap: 200 }).slice(
    0,
    MAX_JOB_CHUNKS
  );

  for (let index = 0; index < chunks.length; index += 1) {
    const content = chunks[index];
    if (!content) continue;

    await query(
      `INSERT INTO document_chunks
         (owner_type, owner_id, chunk_index, content, embedding, metadata)
       VALUES ('JOB', $1::uuid, $2, $3, $4::vector, $5::jsonb)`,
      [
        job.id,
        index,
        content,
        toVectorLiteral(embedText(content)),
        JSON.stringify({ jobId: job.id, chunkIndex: index }),
      ]
    );
  }
}

async function refreshJobChunks(job: {
  id: string;
  title: string;
  description: string;
  requirements: string;
  skills: string[];
}): Promise<void> {
  try {
    await syncJobChunks(job);
  } catch (error) {
    console.error(
      `[jobs] embedding refresh failed for ${job.id}:`,
      error instanceof Error ? error.message : error
    );
  }
}

function publicJobWhere(input: JobListInput): Prisma.JobWhereInput {
  const where: Prisma.JobWhereInput = { status: "PUBLISHED" };
  const and: Prisma.JobWhereInput[] = [];

  if (input.q) {
    and.push({
      OR: [
        { title: { contains: input.q, mode: "insensitive" } },
        { description: { contains: input.q, mode: "insensitive" } },
        { requirements: { contains: input.q, mode: "insensitive" } },
        { skills: { has: input.q } },
        {
          organization: {
            name: { contains: input.q, mode: "insensitive" },
          },
        },
      ],
    });
  }

  if (input.location) {
    and.push({
      location: { contains: input.location, mode: "insensitive" },
    });
  }

  if (input.organization) {
    and.push({
      organization: {
        name: { contains: input.organization, mode: "insensitive" },
      },
    });
  }

  if (input.workMode) and.push({ workMode: input.workMode });
  if (input.experienceLevel) {
    and.push({ experienceLevel: input.experienceLevel });
  }
  if (input.employmentType) {
    and.push({ employmentType: input.employmentType });
  }

  if (input.salaryMin !== undefined) {
    and.push({ salaryMax: { gte: input.salaryMin } });
  }

  if (input.skills.length > 0) {
    and.push({ skills: { hasEvery: input.skills } });
  }

  if (and.length > 0) where.AND = and;

  return where;
}

export async function listPublicJobs(
  input: JobListInput
): Promise<JobListResult> {
  const where = publicJobWhere(input);
  const skip = (input.page - 1) * input.pageSize;

  const orderBy: Prisma.JobOrderByWithRelationInput[] =
    input.sort === "salary"
      ? [
          { salaryMax: { sort: "desc", nulls: "last" } },
          { publishedAt: "desc" },
        ]
      : [{ publishedAt: "desc" }, { createdAt: "desc" }];

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      select: jobCardSelect,
      orderBy,
      skip,
      take: input.pageSize,
    }),
    prisma.job.count({ where }),
  ]);

  return {
    jobs,
    total,
    page: input.page,
    pageSize: input.pageSize,
    totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
  };
}

export async function getPublicJobBySlug(
  slug: string,
  viewerId?: string,
  countView = true
): Promise<{ job: PublicJob; saved: boolean }> {
  const job = await prisma.job.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: publicJobSelect,
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const [saved, counted] = await Promise.all([
    viewerId
      ? prisma.savedJob.findUnique({
          where: { userId_jobId: { userId: viewerId, jobId: job.id } },
          select: { id: true },
        })
      : Promise.resolve(null),
    countView
      ? prisma.job.update({
          where: { id: job.id },
          data: { views: { increment: 1 } },
          select: { views: true },
        })
      : Promise.resolve({ views: job.views }),
  ]);

  return { job: { ...job, views: counted.views }, saved: Boolean(saved) };
}

export async function listOrganizationJobs(
  userId: string,
  organizationId: string
) {
  const membership = await requireMembership(userId, organizationId);

  const jobs = await prisma.job.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { savedBy: true } },
    },
  });

  return {
    jobs,
    viewerRole: membership.role,
    canManage: (JOB_MANAGER_ROLES as readonly string[]).includes(
      membership.role
    ),
  };
}

export async function getOrganizationJob(userId: string, jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const membership = await requireOrganizationRole(
    userId,
    job.organizationId,
    [...JOB_MANAGER_ROLES]
  );

  return { job, viewerRole: membership.role };
}

export async function createJob(userId: string, input: JobCreateInput) {
  await requireOrganizationRole(userId, input.organizationId, [
    ...JOB_MANAGER_ROLES,
  ]);

  const now = new Date();
  const slug = await availableJobSlug(input.title);
  const published = input.status === "PUBLISHED";

  const job = await prisma.job.create({
    data: {
      organizationId: input.organizationId,
      createdById: userId,
      title: input.title,
      slug,
      description: input.description,
      requirements: input.requirements,
      skills: normalizeSkills(input.skills),
      employmentType: input.employmentType,
      experienceLevel: input.experienceLevel,
      workMode: input.workMode,
      location: input.location,
      salaryMin: input.salaryMin,
      salaryMax: input.salaryMax,
      salaryCurrency: input.salaryCurrency,
      status: input.status,
      publishedAt: published ? now : null,
    },
  });

  await refreshJobChunks(job);

  return { job };
}

export async function updateJob(userId: string, input: JobUpdateInput) {
  const existing = await prisma.job.findUnique({ where: { id: input.jobId } });

  if (!existing || existing.organizationId !== input.organizationId) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  await requireOrganizationRole(userId, existing.organizationId, [
    ...JOB_MANAGER_ROLES,
  ]);

  const now = new Date();
  const published = input.status === "PUBLISHED";

  const job = await prisma.job.update({
    where: { id: existing.id },
    data: {
      title: input.title,
      description: input.description,
      requirements: input.requirements,
      skills: normalizeSkills(input.skills),
      employmentType: input.employmentType,
      experienceLevel: input.experienceLevel,
      workMode: input.workMode,
      location: input.location,
      salaryMin: input.salaryMin,
      salaryMax: input.salaryMax,
      salaryCurrency: input.salaryCurrency,
      status: input.status,
      publishedAt: published
        ? (existing.publishedAt ?? now)
        : input.status === "CLOSED"
          ? existing.publishedAt
          : null,
      closedAt: input.status === "CLOSED" ? (existing.closedAt ?? now) : null,
    },
  });

  await refreshJobChunks(job);

  return { job };
}

export async function updateJobStatus(
  userId: string,
  jobId: string,
  status: JobStatus
) {
  const existing = await prisma.job.findUnique({ where: { id: jobId } });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  await requireOrganizationRole(userId, existing.organizationId, [
    ...JOB_MANAGER_ROLES,
  ]);

  const now = new Date();

  const job = await prisma.job.update({
    where: { id: jobId },
    data: {
      status,
      publishedAt:
        status === "PUBLISHED"
          ? (existing.publishedAt ?? now)
          : status === "CLOSED"
            ? existing.publishedAt
            : null,
      closedAt: status === "CLOSED" ? (existing.closedAt ?? now) : null,
    },
  });

  if (status === "PUBLISHED") {
    await refreshJobChunks(job);
  }

  return { job };
}

export async function deleteJob(userId: string, jobId: string) {
  const existing = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, organizationId: true },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  await requireOrganizationRole(userId, existing.organizationId, [
    ...JOB_MANAGER_ROLES,
  ]);

  await prisma.job.delete({ where: { id: jobId } });

  return { deleted: true };
}
