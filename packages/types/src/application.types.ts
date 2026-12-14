import type { z } from "zod";
import type {
  applicationCreateSchema,
  applicationIdSchema,
  applicationListSchema,
  applicationStatusSchema,
  applicationStatusUpdateSchema,
  jobRecommendationSchema,
  skillGapAnalysisSchema,
} from "@team-sync/validators";
import type { Id } from "./common.types";
import type { JobStatus } from "./job.types";
import type { Profile, PublicUserSummary, ResumeStatus } from "./user.types";

export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;
export type ApplicationCreateInput = z.infer<typeof applicationCreateSchema>;
export type ApplicationIdInput = z.infer<typeof applicationIdSchema>;
export type ApplicationStatusUpdateInput = z.infer<
  typeof applicationStatusUpdateSchema
>;
export type ApplicationListInput = z.infer<typeof applicationListSchema>;
export type JobRecommendationInput = z.infer<typeof jobRecommendationSchema>;
export type SkillGapAnalysisInput = z.infer<typeof skillGapAnalysisSchema>;

export interface ApplicationStatusHistoryRecord {
  id: Id;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  actorId: Id | null;
  note: string;
  createdAt: Date;
  actor: PublicUserSummary | null;
}

export interface ApplicationRecord {
  id: Id;
  jobId: Id;
  candidateId: Id;
  resumeId: Id | null;
  coverNote: string;
  status: ApplicationStatus;
  createdAt: Date;
  updatedAt: Date;
  job: {
    id: Id;
    title: string;
    slug: string;
    status: JobStatus;
    organizationId: Id;
    organization: {
      id: Id;
      name: string;
      slug: string;
    };
  };
  candidate: Pick<Profile, "id" | "name" | "email" | "avatarUrl" | "headline">;
  resume: {
    id: Id;
    fileName: string;
    status: ResumeStatus;
  } | null;
  history: ApplicationStatusHistoryRecord[];
}
