import { randomUUID } from "node:crypto";
import { AppError } from "@team-sync/errors";
import { prisma, query, type Prisma } from "@team-sync/database";
import {
  createPresignedUpload,
  deleteObject,
  getDownloadUrl,
  objectExists,
} from "@team-sync/storage";
import type { ResumeListEntry, ResumeUploadInput } from "@team-sync/types";
import { RESUME_MAX_BYTES } from "@team-sync/validators";

const RESUME_EXTENSION: Record<ResumeUploadInput["contentType"], string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
};

export const resumeListSelect = {
  id: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  status: true,
  isPrimary: true,
  parsedJson: true,
  parseError: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ResumeSelect;

async function findOwnedResume(userId: string, resumeId: string) {
  const resume = await prisma.resume.findUnique({ where: { id: resumeId } });

  if (!resume || resume.userId !== userId) {
    throw new AppError("NOT_FOUND", "Resume not found");
  }

  return resume;
}

export async function createResumeUpload(
  userId: string,
  input: ResumeUploadInput
) {
  const extension = RESUME_EXTENSION[input.contentType];
  const key = `resumes/${userId}/${randomUUID()}.${extension}`;

  const upload = await createPresignedUpload({
    key,
    contentType: input.contentType,
    maxBytes: RESUME_MAX_BYTES,
    expiresIn: 600,
  });

  const resume = await prisma.resume.create({
    data: {
      userId,
      fileKey: key,
      fileName: input.fileName,
      mimeType: input.contentType,
      sizeBytes: input.size,
    },
    select: { id: true },
  });

  return {
    resumeId: resume.id,
    key,
    url: upload.url,
    fields: upload.fields,
  };
}

export async function confirmResume(
  userId: string,
  resumeId: string
): Promise<ResumeListEntry> {
  const resume = await findOwnedResume(userId, resumeId);

  if (resume.status === "PARSING" || resume.status === "PARSED") {
    return prisma.resume.findUniqueOrThrow({
      where: { id: resumeId },
      select: resumeListSelect,
    });
  }

  if (!(await objectExists(resume.fileKey))) {
    throw new AppError("NOT_FOUND", "Uploaded file not found");
  }

  const existingPrimary = await prisma.resume.findFirst({
    where: { userId, isPrimary: true, id: { not: resumeId } },
    select: { id: true },
  });

  return prisma.resume.update({
    where: { id: resumeId },
    data: {
      status: "UPLOADED",
      parseError: null,
      isPrimary: existingPrimary ? undefined : true,
    },
    select: resumeListSelect,
  });
}

export async function listResumes(userId: string): Promise<ResumeListEntry[]> {
  return prisma.resume.findMany({
    where: { userId },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
    select: resumeListSelect,
  });
}

export async function getResume(userId: string, resumeId: string) {
  await findOwnedResume(userId, resumeId);

  return prisma.resume.findUniqueOrThrow({
    where: { id: resumeId },
    select: {
      ...resumeListSelect,
      parsedText: true,
      fileKey: true,
    },
  });
}

export async function getPrimaryResumeText(
  userId: string
): Promise<{ id: string; text: string } | null> {
  const resume = await prisma.resume.findFirst({
    where: { userId, status: "PARSED", parsedText: { not: null } },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
    select: { id: true, parsedText: true },
  });

  if (!resume?.parsedText) return null;
  return { id: resume.id, text: resume.parsedText };
}

export async function getResumeDownloadUrl(
  userId: string,
  resumeId: string
): Promise<{ url: string; fileName: string }> {
  const resume = await findOwnedResume(userId, resumeId);

  return {
    url: await getDownloadUrl(resume.fileKey, 300),
    fileName: resume.fileName,
  };
}

export async function setPrimaryResume(
  userId: string,
  resumeId: string
): Promise<void> {
  await findOwnedResume(userId, resumeId);

  await prisma.$transaction([
    prisma.resume.updateMany({
      where: { userId, isPrimary: true },
      data: { isPrimary: false },
    }),
    prisma.resume.update({
      where: { id: resumeId },
      data: { isPrimary: true },
    }),
  ]);
}

export async function deleteResume(
  userId: string,
  resumeId: string
): Promise<void> {
  const resume = await findOwnedResume(userId, resumeId);

  await query(
    `DELETE FROM document_chunks WHERE owner_type = 'RESUME' AND owner_id = $1`,
    [resumeId]
  );

  await prisma.resume.delete({ where: { id: resumeId } });

  try {
    await deleteObject(resume.fileKey);
  } catch {
    // The database row is gone; a stray object is harmless and can be cleaned
    // up by a lifecycle policy.
  }
}

/** Used by the resume parser to refresh embeddings for a resume. */
export async function getResumeFileKey(
  resumeId: string
): Promise<{ userId: string; fileKey: string; mimeType: string } | null> {
  return prisma.resume.findUnique({
    where: { id: resumeId },
    select: { userId: true, fileKey: true, mimeType: true },
  });
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asMonth(value: unknown): string | null {
  const text = asText(value, 20);
  return /^\d{4}(-\d{2})?$/.test(text) ? text : null;
}

/**
 * Copies the parsed resume into the candidate's profile sections. It only
 * creates missing rows, so running it twice (or after manual edits) never
 * duplicates or overwrites anything.
 */
export async function importParsedResume(userId: string, resumeId: string) {
  const resume = await findOwnedResume(userId, resumeId);

  if (!resume.parsedJson || typeof resume.parsedJson !== "object") {
    throw new AppError("NOT_FOUND", "This resume has not been parsed yet");
  }

  const parsed = resume.parsedJson as Record<string, unknown>;
  const counts = { skills: 0, experiences: 0, educations: 0 };

  for (const raw of asArray(parsed.skills)) {
    const name = asText(raw, 60);
    if (!name) continue;

    const existing = await prisma.userSkill.findFirst({
      where: { userId, name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.userSkill.create({
      data: { userId, name, level: 3 },
    });
    counts.skills += 1;
  }

  let experiencePosition = await prisma.experience.count({ where: { userId } });

  for (const raw of asArray(parsed.experience)) {
    const entry = (raw ?? {}) as Record<string, unknown>;
    const company = asText(entry.company, 160);
    const title = asText(entry.title, 120);
    if (!company && !title) continue;

    const existing = await prisma.experience.findFirst({
      where: {
        userId,
        company: { equals: company, mode: "insensitive" },
        title: { equals: title, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (existing) continue;

    const endDate = asMonth(entry.endDate);

    await prisma.experience.create({
      data: {
        userId,
        company: company || "Unknown company",
        title: title || "Role",
        startDate: asMonth(entry.startDate) ?? "",
        endDate,
        current: endDate === null,
        description: asText(entry.description, 2000) || null,
        position: experiencePosition,
      },
    });
    experiencePosition += 1;
    counts.experiences += 1;
  }

  let educationPosition = await prisma.education.count({ where: { userId } });

  for (const raw of asArray(parsed.education)) {
    const entry = (raw ?? {}) as Record<string, unknown>;
    const institution = asText(entry.institution, 160);
    const degree = asText(entry.degree, 120);
    if (!institution && !degree) continue;

    const existing = await prisma.education.findFirst({
      where: {
        userId,
        institution: { equals: institution, mode: "insensitive" },
        degree: { equals: degree, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (existing) continue;

    await prisma.education.create({
      data: {
        userId,
        institution: institution || "Unknown institution",
        degree: degree || "Degree",
        fieldOfStudy: asText(entry.fieldOfStudy, 120) || null,
        startDate: asMonth(entry.startDate),
        endDate: asMonth(entry.endDate),
        position: educationPosition,
      },
    });
    educationPosition += 1;
    counts.educations += 1;
  }

  return { ...counts, imported: counts.skills + counts.experiences + counts.educations };
}
