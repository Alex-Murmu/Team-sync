import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email();

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters");

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

const httpUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (value) => value === "" || /^https?:\/\//i.test(value),
    "Must start with http:// or https://"
  );

export const profileRoleSchema = z.enum(["CANDIDATE", "RECRUITER"]);
export const userRoleSchema = z.enum(["CANDIDATE", "RECRUITER", "ADMIN"]);

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  role: profileRoleSchema.optional(),
  headline: z.string().trim().max(120),
  bio: z.string().trim().max(2000),
  location: z.string().trim().max(120),
  phone: z.string().trim().max(30),
  website: httpUrl,
  linkedinUrl: httpUrl,
  githubUrl: httpUrl,
  desiredRole: z.string().trim().max(120),
  yearsExperience: z.number().int().min(0).max(60).nullable(),
});

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export const avatarContentTypeSchema = z.enum([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const avatarUploadSchema = z.object({
  contentType: avatarContentTypeSchema,
  size: z.number().int().positive().max(AVATAR_MAX_BYTES),
});

export const avatarCompleteSchema = z.object({
  key: z.string().min(1).max(300),
});

export const idSchema = z.object({
  id: z.string().uuid(),
});

const monthSchema = z
  .string()
  .trim()
  .max(7)
  .regex(/^(\d{4}(-\d{2})?)?$/, "Use YYYY or YYYY-MM");

export const educationSchema = z.object({
  institution: z.string().trim().min(2).max(160),
  degree: z.string().trim().min(2).max(120),
  fieldOfStudy: z.string().trim().max(120),
  startDate: monthSchema,
  endDate: monthSchema,
  grade: z.string().trim().max(40),
  description: z.string().trim().max(1000),
});

export const educationUpdateSchema = educationSchema.extend({
  id: z.string().uuid(),
});

export const experienceSchema = z.object({
  company: z.string().trim().min(2).max(160),
  title: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120),
  startDate: z.string().trim().regex(/^\d{4}(-\d{2})?$/, "Use YYYY or YYYY-MM"),
  endDate: monthSchema,
  current: z.boolean().default(false),
  description: z.string().trim().max(2000),
});

export const experienceUpdateSchema = experienceSchema.extend({
  id: z.string().uuid(),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  level: z.number().int().min(1).max(5).default(3),
  yearsExperience: z.number().min(0).max(60).nullable(),
});

export const skillUpdateSchema = skillSchema.extend({
  id: z.string().uuid(),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  techStack: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
  repoUrl: httpUrl,
  liveUrl: httpUrl,
});

export const projectUpdateSchema = projectSchema.extend({
  id: z.string().uuid(),
});

export const RESUME_MAX_BYTES = 10 * 1024 * 1024;

export const resumeStatusSchema = z.enum([
  "PENDING",
  "UPLOADED",
  "PARSING",
  "PARSED",
  "FAILED",
]);

export const resumeContentTypeSchema = z.enum([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const resumeUploadSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  contentType: resumeContentTypeSchema,
  size: z.number().int().positive().max(RESUME_MAX_BYTES),
});

export const resumeConfirmSchema = z.object({
  resumeId: z.string().uuid(),
});

export const interviewStatusSchema = z.enum([
  "DRAFT",
  "IN_PROGRESS",
  "EVALUATING",
  "EVALUATED",
  "FAILED",
]);

export const interviewDifficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);

export const interviewCreateSchema = z.object({
  targetRole: z.string().trim().min(2).max(120),
  difficulty: interviewDifficultySchema.default("MEDIUM"),
  techStack: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  durationMinutes: z.number().int().min(5).max(90).default(30),
  questionCount: z.number().int().min(3).max(10).default(6),
  resumeId: z.string().uuid().nullable().default(null),
  context: z.string().trim().max(4000).default(""),
});

export const interviewAnswerSchema = z.object({
  id: z.string().uuid(),
  questionId: z.string().uuid(),
  answer: z.string().trim().min(1).max(10_000),
});

export const organizationRoleSchema = z.enum([
  "OWNER",
  "ADMIN",
  "RECRUITER",
  "INTERVIEWER",
]);

export const invitationStatusSchema = z.enum([
  "PENDING",
  "ACCEPTED",
  "REVOKED",
  "EXPIRED",
]);

const organizationSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(60)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens"
  );

export const organizationCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: organizationSlugSchema.optional(),
  logoUrl: httpUrl.default(""),
  website: httpUrl.default(""),
});

export const organizationUpdateSchema = organizationCreateSchema.extend({
  organizationId: z.string().uuid(),
});

export const organizationIdSchema = z.object({
  organizationId: z.string().uuid(),
});

export const organizationSwitchSchema = z.object({
  organizationId: z.string().uuid(),
});

export const memberUpdateSchema = z.object({
  organizationId: z.string().uuid(),
  memberId: z.string().uuid(),
  role: organizationRoleSchema.optional(),
  departmentId: z.string().uuid().nullable().optional(),
});

export const memberRemoveSchema = z.object({
  organizationId: z.string().uuid(),
  memberId: z.string().uuid(),
});

export const invitationCreateSchema = z.object({
  organizationId: z.string().uuid(),
  email: emailSchema,
  role: organizationRoleSchema.default("INTERVIEWER"),
  departmentId: z.string().uuid().nullable().default(null),
});

export const invitationRevokeSchema = z.object({
  organizationId: z.string().uuid(),
  invitationId: z.string().uuid(),
});

export const invitationTokenSchema = z.object({
  token: z.string().trim().min(10).max(200),
});

export const departmentCreateSchema = z.object({
  organizationId: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).default(""),
});

export const departmentUpdateSchema = departmentCreateSchema.extend({
  departmentId: z.string().uuid(),
});

export const departmentDeleteSchema = z.object({
  organizationId: z.string().uuid(),
  departmentId: z.string().uuid(),
});

export const jobStatusSchema = z.enum(["DRAFT", "PUBLISHED", "CLOSED"]);
export const employmentTypeSchema = z.enum([
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
]);
export const workModeSchema = z.enum(["ONSITE", "REMOTE", "HYBRID"]);
export const experienceLevelSchema = z.enum([
  "ENTRY",
  "JUNIOR",
  "MID",
  "SENIOR",
  "LEAD",
]);

const jobSkillSchema = z.string().trim().min(1).max(40);

const salaryFields = {
  salaryMin: z.number().int().min(0).max(10_000_000).nullable().default(null),
  salaryMax: z.number().int().min(0).max(10_000_000).nullable().default(null),
};

function salaryRangeIsValid(value: {
  salaryMin: number | null;
  salaryMax: number | null;
}) {
  return (
    value.salaryMin === null ||
    value.salaryMax === null ||
    value.salaryMax >= value.salaryMin
  );
}

export const jobCreateSchema = z
  .object({
    organizationId: z.string().uuid(),
    title: z.string().trim().min(2).max(140),
    description: z.string().trim().min(30).max(20_000),
    requirements: z.string().trim().max(10_000).default(""),
    skills: z.array(jobSkillSchema).max(30).default([]),
    employmentType: employmentTypeSchema.default("FULL_TIME"),
    experienceLevel: experienceLevelSchema.default("MID"),
    workMode: workModeSchema.default("ONSITE"),
    location: z.string().trim().min(2).max(160),
    ...salaryFields,
    salaryCurrency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code")
      .default("USD"),
    status: jobStatusSchema.default("DRAFT"),
  })
  .refine(salaryRangeIsValid, {
    message: "Maximum salary must be greater than or equal to the minimum",
    path: ["salaryMax"],
  });

export const jobUpdateSchema = jobCreateSchema
  .extend({ jobId: z.string().uuid() })
  .refine(salaryRangeIsValid, {
    message: "Maximum salary must be greater than or equal to the minimum",
    path: ["salaryMax"],
  });

export const jobIdSchema = z.object({
  jobId: z.string().uuid(),
});

export const jobStatusUpdateSchema = z.object({
  jobId: z.string().uuid(),
  status: jobStatusSchema,
});

export const jobSlugSchema = z.object({
  slug: z.string().trim().min(2).max(160),
  /** Metadata/SEO fetches pass false so one page view counts once. */
  countView: z.boolean().optional(),
});

export const jobListSchema = z.object({
  q: z.string().trim().max(120).default(""),
  location: z.string().trim().max(120).default(""),
  workMode: workModeSchema.optional(),
  experienceLevel: experienceLevelSchema.optional(),
  employmentType: employmentTypeSchema.optional(),
  salaryMin: z.number().int().min(0).max(10_000_000).optional(),
  skills: z.array(jobSkillSchema).max(10).default([]),
  organization: z.string().trim().max(160).default(""),
  sort: z.enum(["recent", "salary"]).default("recent"),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(50).default(12),
});

export const savedJobSchema = z.object({
  jobId: z.string().uuid(),
});

export const applicationStatusSchema = z.enum([
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
]);

export const applicationCreateSchema = z.object({
  jobId: z.string().uuid(),
  resumeId: z.string().uuid().optional(),
  coverNote: z.string().trim().max(5000).default(""),
});

export const applicationIdSchema = z.object({
  applicationId: z.string().uuid(),
});

export const applicationStatusUpdateSchema = z.object({
  applicationId: z.string().uuid(),
  status: applicationStatusSchema,
  note: z.string().trim().max(1000).default(""),
});

export const applicationListSchema = z.object({
  jobId: z.string().uuid().optional(),
  status: applicationStatusSchema.optional(),
  q: z.string().trim().max(120).default(""),
  sort: z.enum(["recent", "status"]).default("recent"),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(50).default(25),
});

export const echoSchema = z.object({
  message: z.string().min(1).max(500),
});

export const screeningRecommendationSchema = z.enum([
  "SHORTLIST",
  "REJECT",
  "HOLD",
]);

export const screeningReportStatusSchema = z.enum([
  "PENDING",
  "COMPLETED",
  "FAILED",
]);

export const screeningTemplateCreateSchema = z.object({
  jobId: z.string().uuid(),
  title: z.string().trim().min(1).max(120).default("Screening"),
  description: z.string().trim().max(5000).default(""),
  questions: z.array(z.string().trim().max(400)).max(30).default([]),
  passingThreshold: z.number().int().min(0).max(100).default(70),
  deadlineAt: z.string().datetime().optional(),
});

export const screeningTemplateUpdateSchema = screeningTemplateCreateSchema
  .partial()
  .extend({ templateId: z.string().uuid() });

export const screeningTemplateIdSchema = z.object({
  templateId: z.string().uuid(),
});

export const screeningStartSchema = z.object({
  applicationId: z.string().uuid(),
});

export const screeningReportReviewSchema = z.object({
  reportId: z.string().uuid(),
  decision: screeningRecommendationSchema,
  reviewerNote: z.string().trim().max(2000).default(""),
});

export const screeningReportGetSchema = z.object({
  reportId: z.string().uuid(),
});

export const interviewSlotStatusSchema = z.enum([
  "AVAILABLE",
  "BOOKED",
  "COMPLETED",
  "CANCELLED",
]);

export const interviewBookingStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
]);

export const hireRecommendationSchema = z.enum(["HIRE", "NO_HIRE", "MAYBE"]);

export const decisionOutcomeSchema = z.enum(["HIRE", "REJECT", "HOLD"]);

export const offerStatusSchema = z.enum([
  "SENT",
  "ACCEPTED",
  "DECLINED",
  "REVOKED",
]);

export const interviewSlotCreateSchema = z.object({
  title: z.string().trim().min(1).max(120).default("Interview"),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  timeZone: z.string().trim().min(1).max(64).default("UTC"),
  maxCandidates: z.number().int().min(1).max(20).default(1),
});

export const interviewSlotIdSchema = z.object({
  slotId: z.string().uuid(),
});

export const interviewBookingSchema = z.object({
  slotId: z.string().uuid(),
});

export const interviewerAssignmentSchema = z.object({
  sessionId: z.string().uuid(),
  interviewerId: z.string().uuid(),
});

export const interviewFeedbackSchema = z.object({
  sessionId: z.string().uuid(),
  overallRating: z.number().int().min(1).max(5).default(3),
  hireRecommendation: hireRecommendationSchema.default("MAYBE"),
  strengths: z.array(z.string().trim().max(200)).max(10).default([]),
  concerns: z.array(z.string().trim().max(200)).max(10).default([]),
  feedbackText: z.string().trim().max(5000).default(""),
});

export const hiringDecisionSchema = z.object({
  applicationId: z.string().uuid(),
  decision: decisionOutcomeSchema,
  rationale: z.string().trim().max(5000).default(""),
});

export const offerCreateSchema = z.object({
  applicationId: z.string().uuid(),
  position: z.string().trim().min(1).max(200),
  compensation: z.number().int().min(0),
  currency: z.string().trim().length(3).default("USD"),
  startDate: z.string().datetime(),
  expiryDate: z.string().datetime(),
});

export const offerRespondSchema = z.object({
  offerId: z.string().uuid(),
  accept: z.boolean(),
});

export const notificationTypeSchema = z.enum([
  "APPLICATION",
  "MESSAGE",
  "INTERVIEW",
  "OFFER",
  "SYSTEM",
]);

export const notificationCreateSchema = z.object({
  userId: z.string().uuid(),
  type: notificationTypeSchema.default("SYSTEM"),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(5000),
  link: z.string().trim().max(500).optional(),
});

export const notificationIdSchema = z.object({
  notificationId: z.string().uuid(),
});

export const notificationListSchema = z.object({
  unreadOnly: z.boolean().default(false),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(50).default(25),
});

export const conversationCreateSchema = z.object({
  title: z.string().trim().max(200).optional(),
  participantIds: z.array(z.string().uuid()).min(2).max(20),
});

export const conversationIdSchema = z.object({
  conversationId: z.string().uuid(),
});

export const messageCreateSchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().trim().min(1).max(10000),
});

export const messageListSchema = z.object({
  conversationId: z.string().uuid(),
  page: z.number().int().min(1).max(1000).default(1),
  pageSize: z.number().int().min(1).max(100).default(50),
});

export const jobRecommendationSchema = z.object({
  limit: z.number().int().min(1).max(50).default(10),
});

export const skillGapAnalysisSchema = z.object({
  jobId: z.string().uuid(),
});

export const organizationVerifySchema = z.object({
  organizationId: z.string().uuid(),
  verified: z.boolean(),
});
