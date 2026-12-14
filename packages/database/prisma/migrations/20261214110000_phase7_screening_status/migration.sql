-- Create ScreeningReportStatus enum
CREATE TYPE "ScreeningReportStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- Add status and evaluated_at columns to screening_reports
ALTER TABLE "screening_reports" ADD COLUMN "status" "ScreeningReportStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "screening_reports" ADD COLUMN "evaluated_at" TIMESTAMP(3);