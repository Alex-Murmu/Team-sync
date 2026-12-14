import { AppError } from "@team-sync/errors";
import { prisma } from "@team-sync/database";
import type {
  EducationInput,
  EducationUpdateInput,
  ExperienceInput,
  ExperienceUpdateInput,
  ProfileCompletion,
  ProjectInput,
  ProjectUpdateInput,
  SkillInput,
  SkillUpdateInput,
} from "@team-sync/types";

function emptyToNull(value: string): string | null {
  return value.trim() === "" ? null : value.trim();
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function listEducation(userId: string) {
  return prisma.education.findMany({
    where: { userId },
    orderBy: [{ position: "asc" }, { startDate: "desc" }],
  });
}

export async function createEducation(
  userId: string,
  input: EducationInput
) {
  const count = await prisma.education.count({ where: { userId } });

  return prisma.education.create({
    data: {
      userId,
      institution: input.institution,
      degree: input.degree,
      fieldOfStudy: emptyToNull(input.fieldOfStudy),
      startDate: emptyToNull(input.startDate),
      endDate: emptyToNull(input.endDate),
      grade: emptyToNull(input.grade),
      description: emptyToNull(input.description),
      position: count,
    },
  });
}

export async function updateEducation(
  userId: string,
  input: EducationUpdateInput
) {
  const existing = await prisma.education.findFirst({
    where: { id: input.id, userId },
    select: { id: true },
  });

  if (!existing) throw new AppError("NOT_FOUND", "Education entry not found");

  return prisma.education.update({
    where: { id: input.id },
    data: {
      institution: input.institution,
      degree: input.degree,
      fieldOfStudy: emptyToNull(input.fieldOfStudy),
      startDate: emptyToNull(input.startDate),
      endDate: emptyToNull(input.endDate),
      grade: emptyToNull(input.grade),
      description: emptyToNull(input.description),
    },
  });
}

export async function deleteEducation(userId: string, id: string) {
  const result = await prisma.education.deleteMany({ where: { id, userId } });
  if (result.count === 0) {
    throw new AppError("NOT_FOUND", "Education entry not found");
  }
}

export async function listExperience(userId: string) {
  return prisma.experience.findMany({
    where: { userId },
    orderBy: [{ position: "asc" }, { startDate: "desc" }],
  });
}

export async function createExperience(
  userId: string,
  input: ExperienceInput
) {
  const count = await prisma.experience.count({ where: { userId } });

  return prisma.experience.create({
    data: {
      userId,
      company: input.company,
      title: input.title,
      location: emptyToNull(input.location),
      startDate: input.startDate,
      endDate: input.current ? null : emptyToNull(input.endDate),
      current: input.current,
      description: emptyToNull(input.description),
      position: count,
    },
  });
}

export async function updateExperience(
  userId: string,
  input: ExperienceUpdateInput
) {
  const existing = await prisma.experience.findFirst({
    where: { id: input.id, userId },
    select: { id: true },
  });

  if (!existing) throw new AppError("NOT_FOUND", "Experience entry not found");

  return prisma.experience.update({
    where: { id: input.id },
    data: {
      company: input.company,
      title: input.title,
      location: emptyToNull(input.location),
      startDate: input.startDate,
      endDate: input.current ? null : emptyToNull(input.endDate),
      current: input.current,
      description: emptyToNull(input.description),
    },
  });
}

export async function deleteExperience(userId: string, id: string) {
  const result = await prisma.experience.deleteMany({ where: { id, userId } });
  if (result.count === 0) {
    throw new AppError("NOT_FOUND", "Experience entry not found");
  }
}

export async function listSkills(userId: string) {
  return prisma.userSkill.findMany({
    where: { userId },
    orderBy: [{ level: "desc" }, { name: "asc" }],
  });
}

export async function createSkill(userId: string, input: SkillInput) {
  const name = input.name.trim();

  try {
    return await prisma.userSkill.upsert({
      where: { userId_name: { userId, name } },
      create: {
        userId,
        name,
        level: input.level,
        yearsExperience: input.yearsExperience,
      },
      update: {
        level: input.level,
        yearsExperience: input.yearsExperience,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("SKILL_EXISTS", "That skill already exists");
    }
    throw error;
  }
}

export async function updateSkill(userId: string, input: SkillUpdateInput) {
  const existing = await prisma.userSkill.findFirst({
    where: { id: input.id, userId },
    select: { id: true },
  });

  if (!existing) throw new AppError("NOT_FOUND", "Skill not found");

  try {
    return await prisma.userSkill.update({
      where: { id: input.id },
      data: {
        name: input.name.trim(),
        level: input.level,
        yearsExperience: input.yearsExperience,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("SKILL_EXISTS", "You already have that skill");
    }
    throw error;
  }
}

export async function deleteSkill(userId: string, id: string) {
  const result = await prisma.userSkill.deleteMany({ where: { id, userId } });
  if (result.count === 0) {
    throw new AppError("NOT_FOUND", "Skill not found");
  }
}

export async function listProjects(userId: string) {
  return prisma.project.findMany({
    where: { userId },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
  });
}

export async function createProject(userId: string, input: ProjectInput) {
  const count = await prisma.project.count({ where: { userId } });

  return prisma.project.create({
    data: {
      userId,
      title: input.title,
      description: input.description,
      techStack: input.techStack,
      repoUrl: emptyToNull(input.repoUrl),
      liveUrl: emptyToNull(input.liveUrl),
      position: count,
    },
  });
}

export async function updateProject(
  userId: string,
  input: ProjectUpdateInput
) {
  const existing = await prisma.project.findFirst({
    where: { id: input.id, userId },
    select: { id: true },
  });

  if (!existing) throw new AppError("NOT_FOUND", "Project not found");

  return prisma.project.update({
    where: { id: input.id },
    data: {
      title: input.title,
      description: input.description,
      techStack: input.techStack,
      repoUrl: emptyToNull(input.repoUrl),
      liveUrl: emptyToNull(input.liveUrl),
    },
  });
}

export async function deleteProject(userId: string, id: string) {
  const result = await prisma.project.deleteMany({ where: { id, userId } });
  if (result.count === 0) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
}

export async function getProfileCompletion(
  userId: string
): Promise<ProfileCompletion> {
  const [user, resumes, experiences, educations, skills, projects] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          avatarUrl: true,
          headline: true,
          bio: true,
          location: true,
          desiredRole: true,
          yearsExperience: true,
        },
      }),
      prisma.resume.count({ where: { userId, status: "PARSED" } }),
      prisma.experience.count({ where: { userId } }),
      prisma.education.count({ where: { userId } }),
      prisma.userSkill.count({ where: { userId } }),
      prisma.project.count({ where: { userId } }),
    ]);

  if (!user) throw new AppError("NOT_FOUND", "User not found");

  const checks: Array<{ label: string; done: boolean; weight: number }> = [
    { label: "Add a profile photo", done: Boolean(user.avatarUrl), weight: 5 },
    { label: "Write a short headline", done: Boolean(user.headline), weight: 5 },
    { label: "Add a bio", done: Boolean(user.bio), weight: 10 },
    { label: "Add your location", done: Boolean(user.location), weight: 5 },
    { label: "Set a desired role", done: Boolean(user.desiredRole), weight: 5 },
    {
      label: "Add years of experience",
      done: user.yearsExperience !== null,
      weight: 5,
    },
    {
      label: "Upload a resume (parsed)",
      done: resumes > 0,
      weight: 20,
    },
    { label: "Add work experience", done: experiences > 0, weight: 15 },
    { label: "Add education", done: educations > 0, weight: 10 },
    { label: "Add at least 3 skills", done: skills >= 3, weight: 15 },
    { label: "Add a portfolio project", done: projects > 0, weight: 5 },
  ];

  const percentage = checks
    .filter((check) => check.done)
    .reduce((total, check) => total + check.weight, 0);

  return {
    percentage,
    missing: checks.filter((check) => !check.done).map((check) => check.label),
    counts: { resumes, experiences, educations, skills, projects },
  };
}
