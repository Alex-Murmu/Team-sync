import type { z } from "zod";
import type {
  screeningRecommendationSchema,
  screeningReportGetSchema,
  screeningReportReviewSchema,
  screeningReportStatusSchema,
  screeningStartSchema,
  screeningTemplateCreateSchema,
  screeningTemplateIdSchema,
  screeningTemplateUpdateSchema,
} from "@team-sync/validators";
import type { ApplicationStatus } from "./application.types";
import type { Id, JsonValue } from "./common.types";
import type { JobStatus } from "./job.types";
import type { Profile } from "./user.types";

export type ScreeningRecommendation = z.infer<
  typeof screeningRecommendationSchema
>;
export type ScreeningReportStatus = z.infer<typeof screeningReportStatusSchema>;

export type ScreeningTemplateCreateInput = z.infer<
  typeof screeningTemplateCreateSchema
>;
export type ScreeningTemplateUpdateInput = z.infer<
  typeof screeningTemplateUpdateSchema
>;
export type ScreeningTemplateIdInput = z.infer<
  typeof screeningTemplateIdSchema
>;
export type ScreeningStartInput = z.infer<typeof screeningStartSchema>;
export type ScreeningReportReviewInput = z.infer<
  typeof screeningReportReviewSchema
>;
export type ScreeningReportGetInput = z.infer<typeof screeningReportGetSchema>;

export interface ScreeningTemplateRecord {
  id: Id;
  jobId: Id;
  title: string;
  description: string | null;
  customQuestions: JsonValue | null;
  passingThreshold: number;
  deadlineAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  job: {
    id: Id;
    title: string;
    slug: string;
    status: JobStatus;
    organizationId: Id;
  };
}

export interface ScreeningReportRecord {
  id: Id;
  applicationId: Id;
  interviewSessionId: Id | null;
  status: ScreeningReportStatus;
  overallScore: number;
  passed: boolean;
  redFlags: string[];
  skillBreakdown: JsonValue | null;
  transcriptHighlights: JsonValue | null;
  recommendation: ScreeningRecommendation | null;
  reviewerNote: string | null;
  reviewedById: Id | null;
  reviewedAt: Date | null;
  evaluatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  application: {
    id: Id;
    status: ApplicationStatus;
    candidateId: Id;
    jobId: Id;
    job: {
      id: Id;
      title: string;
      slug: string;
      organizationId: Id;
      organization: {
        id: Id;
        name: string;
        slug: string;
      };
    };
    candidate: Pick<
      Profile,
      "id" | "name" | "email" | "avatarUrl" | "headline"
    >;
  };
}
