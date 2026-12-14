import type { z } from "zod";
import type {
  avatarCompleteSchema,
  avatarContentTypeSchema,
  avatarUploadSchema,
  educationSchema,
  educationUpdateSchema,
  experienceSchema,
  experienceUpdateSchema,
  loginSchema,
  profileRoleSchema,
  profileUpdateSchema,
  projectSchema,
  projectUpdateSchema,
  registerSchema,
  resumeConfirmSchema,
  resumeContentTypeSchema,
  resumeStatusSchema,
  resumeUploadSchema,
  skillSchema,
  skillUpdateSchema,
  userRoleSchema,
} from "@team-sync/validators";
import type { Id, JsonValue } from "./common.types";

export type UserRole = z.infer<typeof userRoleSchema>;
export type ProfileRole = z.infer<typeof profileRoleSchema>;

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type AvatarContentType = z.infer<typeof avatarContentTypeSchema>;
export type AvatarUploadInput = z.infer<typeof avatarUploadSchema>;
export type AvatarCompleteInput = z.infer<typeof avatarCompleteSchema>;

export interface AuthTokenPayload {
  sub: string;
  email: string;
  jti: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  nbf?: number;
  iat?: number;
}

export interface SessionRecord {
  id: Id;
  userId: Id;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface PublicUser {
  id: Id;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
  createdAt: Date;
}

export type PublicUserSummary = Pick<PublicUser, "id" | "name" | "email">;

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export interface Profile extends PublicUser {
  avatarKey: string | null;
  headline: string | null;
  bio: string | null;
  location: string | null;
  phone: string | null;
  website: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  desiredRole: string | null;
  yearsExperience: number | null;
  updatedAt: Date;
}

export interface ProfileCompletion {
  percentage: number;
  missing: string[];
  counts: {
    resumes: number;
    experiences: number;
    educations: number;
    skills: number;
    projects: number;
  };
}

export type EducationInput = z.infer<typeof educationSchema>;
export type EducationUpdateInput = z.infer<typeof educationUpdateSchema>;

export interface EducationRecord {
  id: Id;
  userId: Id;
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  startDate: string | null;
  endDate: string | null;
  grade: string | null;
  description: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ExperienceInput = z.infer<typeof experienceSchema>;
export type ExperienceUpdateInput = z.infer<typeof experienceUpdateSchema>;

export interface ExperienceRecord {
  id: Id;
  userId: Id;
  company: string;
  title: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  current: boolean;
  description: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export type SkillInput = z.infer<typeof skillSchema>;
export type SkillUpdateInput = z.infer<typeof skillUpdateSchema>;

export interface SkillRecord {
  id: Id;
  userId: Id;
  name: string;
  level: number;
  yearsExperience: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export type ProjectInput = z.infer<typeof projectSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;

export interface ProjectRecord {
  id: Id;
  userId: Id;
  title: string;
  description: string;
  techStack: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ResumeStatus = z.infer<typeof resumeStatusSchema>;
export type ResumeContentType = z.infer<typeof resumeContentTypeSchema>;
export type ResumeUploadInput = z.infer<typeof resumeUploadSchema>;
export type ResumeConfirmInput = z.infer<typeof resumeConfirmSchema>;

export interface ResumeListEntry {
  id: Id;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: ResumeStatus;
  isPrimary: boolean;
  parsedJson: JsonValue | null;
  parseError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ParsedExperience {
  company: string;
  title: string;
  startDate: string | null;
  endDate: string | null;
  description: string;
}

export interface ParsedEducation {
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  startDate: string | null;
  endDate: string | null;
}

export interface ParsedResume {
  summary: string;
  skills: string[];
  experience: ParsedExperience[];
  education: ParsedEducation[];
}
