import type { z } from "zod";
import type {
  employmentTypeSchema,
  experienceLevelSchema,
  jobCreateSchema,
  jobIdSchema,
  jobListSchema,
  jobSlugSchema,
  jobStatusSchema,
  jobStatusUpdateSchema,
  jobUpdateSchema,
  savedJobSchema,
  workModeSchema,
} from "@team-sync/validators";
import type { Id } from "./common.types";

export type JobStatus = z.infer<typeof jobStatusSchema>;
export type EmploymentType = z.infer<typeof employmentTypeSchema>;
export type WorkMode = z.infer<typeof workModeSchema>;
export type ExperienceLevel = z.infer<typeof experienceLevelSchema>;

export type JobCreateInput = z.infer<typeof jobCreateSchema>;
export type JobUpdateInput = z.infer<typeof jobUpdateSchema>;
export type JobIdInput = z.infer<typeof jobIdSchema>;
export type JobStatusUpdateInput = z.infer<typeof jobStatusUpdateSchema>;
export type JobSlugInput = z.infer<typeof jobSlugSchema>;
export type JobListInput = z.infer<typeof jobListSchema>;
export type SavedJobInput = z.infer<typeof savedJobSchema>;

export type JobSearchParams = Record<string, string | string[] | undefined>;

export interface JobOrganizationSummary {
  id: Id;
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface JobCard {
  id: Id;
  title: string;
  slug: string;
  description: string;
  skills: string[];
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  publishedAt: Date | null;
  organization: JobOrganizationSummary;
}

export interface PublicJob extends JobCard {
  requirements: string;
  status: JobStatus;
  views: number;
  createdAt: Date;
  organization: JobOrganizationSummary & { website: string | null };
}

export interface SavedJob extends JobCard {
  savedAt: Date;
}

export interface JobRecord {
  id: Id;
  organizationId: Id;
  createdById: Id | null;
  title: string;
  slug: string;
  description: string;
  requirements: string;
  skills: string[];
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  workMode: WorkMode;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  status: JobStatus;
  views: number;
  publishedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ManagedJob extends JobRecord {
  _count: { savedBy: number };
}

export interface JobListResult {
  jobs: JobCard[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
