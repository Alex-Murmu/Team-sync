import { prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import { jobCardSelect } from "./service";

export async function listSavedJobs(userId: string) {
  const saved = await prisma.savedJob.findMany({
    where: {
      userId,
      job: { status: { in: ["PUBLISHED", "CLOSED"] } },
    },
    orderBy: { createdAt: "desc" },
    include: { job: { select: jobCardSelect } },
  });

  return {
    jobs: saved.map((entry) => ({
      ...entry.job,
      savedAt: entry.createdAt,
    })),
  };
}

export async function listSavedJobIds(userId: string) {
  const saved = await prisma.savedJob.findMany({
    where: { userId },
    select: { jobId: true },
  });

  return { jobIds: saved.map((entry) => entry.jobId) };
}

/** Bookmark toggle: one row per (user, job), enforced by a unique index. */
export async function toggleSavedJob(userId: string, jobId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, status: true },
  });

  if (!job || job.status === "DRAFT") {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const existing = await prisma.savedJob.findUnique({
    where: { userId_jobId: { userId, jobId } },
    select: { id: true },
  });

  if (existing) {
    await prisma.savedJob.delete({ where: { id: existing.id } });
    return { saved: false };
  }

  await prisma.savedJob.create({ data: { userId, jobId } });
  return { saved: true };
}
