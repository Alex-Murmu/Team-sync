import type { z } from "zod";
import type {
  decisionOutcomeSchema,
  hireRecommendationSchema,
  hiringDecisionSchema,
  interviewAnswerSchema,
  interviewBookingSchema,
  interviewBookingStatusSchema,
  interviewCreateSchema,
  interviewDifficultySchema,
  interviewerAssignmentSchema,
  interviewFeedbackSchema,
  interviewSlotCreateSchema,
  interviewSlotIdSchema,
  interviewSlotStatusSchema,
  interviewStatusSchema,
  offerCreateSchema,
  offerRespondSchema,
  offerStatusSchema,
} from "@team-sync/validators";
import type { ApplicationStatus } from "./application.types";
import type { Id } from "./common.types";
import type { JobStatus } from "./job.types";
import type { PublicUser, PublicUserSummary } from "./user.types";

export type InterviewStatus = z.infer<typeof interviewStatusSchema>;
export type InterviewDifficulty = z.infer<typeof interviewDifficultySchema>;
export type InterviewSlotStatus = z.infer<typeof interviewSlotStatusSchema>;
export type InterviewBookingStatus = z.infer<
  typeof interviewBookingStatusSchema
>;
export type HireRecommendation = z.infer<typeof hireRecommendationSchema>;
export type DecisionOutcome = z.infer<typeof decisionOutcomeSchema>;
export type OfferStatus = z.infer<typeof offerStatusSchema>;

export type InterviewCreateInput = z.infer<typeof interviewCreateSchema>;
export type InterviewAnswerInput = z.infer<typeof interviewAnswerSchema>;
export type InterviewSlotCreateInput = z.infer<
  typeof interviewSlotCreateSchema
>;
export type InterviewSlotIdInput = z.infer<typeof interviewSlotIdSchema>;
export type InterviewBookingInput = z.infer<typeof interviewBookingSchema>;
export type InterviewerAssignmentInput = z.infer<
  typeof interviewerAssignmentSchema
>;
export type InterviewFeedbackInput = z.infer<typeof interviewFeedbackSchema>;
export type HiringDecisionInput = z.infer<typeof hiringDecisionSchema>;
export type OfferCreateInput = z.infer<typeof offerCreateSchema>;
export type OfferRespondInput = z.infer<typeof offerRespondSchema>;

export interface ChatMessage {
  role: "system" | "user";
  content: string;
}

export interface GeneratedQuestion {
  prompt: string;
  category: string;
  expectedPoints: string[];
}

export interface InterviewQuestionInput {
  targetRole: string;
  difficulty: InterviewDifficulty;
  techStack: string[];
  contextChunks: string[];
  count: number;
}

export interface AnswerEvaluation {
  technical: number;
  clarity: number;
  depth: number;
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface FollowUpQuestionInput {
  question: GeneratedQuestion;
  answer: string;
  existingFollowUps: number;
}

export interface InterviewSummaryInput {
  targetRole: string;
  answered: number;
  total: number;
  overallScore: number;
  categoryScores: Array<{ category: string; score: number }>;
  strengths: string[];
  improvements: string[];
}

export interface InterviewQuestionRecord {
  id: Id;
  sessionId: Id;
  position: number;
  prompt: string;
  category: string;
  expectedPoints: string[];
  isFollowUp: boolean;
  sourceQuestionId: Id | null;
  answer: string | null;
  answeredAt: Date | null;
  technical: number | null;
  clarity: number | null;
  depth: number | null;
  score: number | null;
  feedback: string | null;
  strengths: string[];
  improvements: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface InterviewSessionDetail {
  id: Id;
  userId: Id;
  resumeId: Id | null;
  targetRole: string;
  difficulty: InterviewDifficulty;
  techStack: string[];
  durationMinutes: number;
  questionCount: number;
  context: string | null;
  status: InterviewStatus;
  startedAt: Date | null;
  completedAt: Date | null;
  evaluatedAt: Date | null;
  overallScore: number | null;
  summary: string | null;
  evaluationError: string | null;
  strengths: string[];
  improvements: string[];
  createdAt: Date;
  updatedAt: Date;
  questions: InterviewQuestionRecord[];
  resume: { fileName: string } | null;
}

export interface InterviewListEntry {
  id: Id;
  targetRole: string;
  difficulty: InterviewDifficulty;
  status: InterviewStatus;
  durationMinutes: number;
  questionCount: number;
  overallScore: number | null;
  createdAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  answered: number;
  questionTotal: number;
  scoredQuestions: number;
}

export interface InterviewSlotRecord {
  id: Id;
  jobId: Id;
  title: string;
  startTime: Date;
  endTime: Date;
  timeZone: string;
  status: InterviewSlotStatus;
  maxCandidates: number;
  createdById: Id;
  createdAt: Date;
  updatedAt: Date;
  job: {
    id: Id;
    title: string;
    slug: string;
    status: JobStatus;
    organizationId: Id;
  };
  _count: { bookings: number };
}

export interface InterviewBookingRecord {
  id: Id;
  slotId: Id;
  candidateId: Id;
  jobId: Id;
  sessionId: Id | null;
  status: InterviewBookingStatus;
  bookedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  slot: Pick<
    InterviewSlotRecord,
    "id" | "title" | "startTime" | "endTime" | "timeZone"
  >;
  candidate: Pick<PublicUser, "id" | "name" | "email" | "avatarUrl">;
}

export interface InterviewerAssignmentRecord {
  id: Id;
  sessionId: Id;
  interviewerId: Id;
  assignedById: Id | null;
  assignedAt: Date;
  interviewer: Pick<PublicUser, "id" | "name" | "email" | "avatarUrl">;
}

export interface InterviewFeedbackRecord {
  id: Id;
  sessionId: Id;
  interviewerId: Id;
  overallRating: number;
  hireRecommendation: HireRecommendation;
  strengths: string[];
  concerns: string[];
  feedbackText: string | null;
  submittedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  interviewer: PublicUserSummary;
}

export interface HiringDecisionRecord {
  id: Id;
  applicationId: Id;
  decision: DecisionOutcome;
  rationale: string | null;
  decidedById: Id | null;
  decidedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OfferRecord {
  id: Id;
  applicationId: Id;
  candidateId: Id;
  sentById: Id | null;
  position: string;
  compensation: number;
  currency: string;
  startDate: Date;
  expiryDate: Date;
  status: OfferStatus;
  offerLetterUrl: string | null;
  acceptedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  application: {
    id: Id;
    jobId: Id;
    candidateId: Id;
    status: ApplicationStatus;
    job: {
      id: Id;
      title: string;
      slug: string;
      organizationId: Id;
      organization: {
        id: Id;
        name: string;
      };
    };
  };
  candidate: PublicUserSummary;
}
