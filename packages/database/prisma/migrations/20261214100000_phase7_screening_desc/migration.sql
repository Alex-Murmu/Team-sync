-- Add interview_session_id and description columns
ALTER TABLE "screening_reports" ADD COLUMN "interview_session_id" UUID;
ALTER TABLE "screening_templates" ADD COLUMN "description" TEXT;

-- Add unique constraint on screening_reports.interview_session_id
CREATE UNIQUE INDEX "screening_reports_interview_session_id_key" ON "screening_reports"("interview_session_id");