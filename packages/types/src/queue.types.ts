import type { Id } from "./common.types";

export type JobName =
  | "sync-team"
  | "send-invite"
  | "cleanup"
  | "parse-resume"
  | "evaluate-interview"
  | "send-email";

export interface SyncTeamJobPayload {
  teamId: Id;
  requestedBy: Id;
}

export interface SendInviteJobPayload {
  teamId: Id;
  email: string;
  invitedBy: Id;
}

export interface CleanupJobPayload {
  olderThan: string;
}

export interface ParseResumeJobPayload {
  resumeId: Id;
}

export interface EvaluateInterviewJobPayload {
  interviewId: Id;
}

export interface SendEmailJobPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface JobPayloadMap {
  "sync-team": SyncTeamJobPayload;
  "send-invite": SendInviteJobPayload;
  cleanup: CleanupJobPayload;
  "parse-resume": ParseResumeJobPayload;
  "evaluate-interview": EvaluateInterviewJobPayload;
  "send-email": SendEmailJobPayload;
}

export type JobPayload<T extends JobName = JobName> = JobPayloadMap[T];
