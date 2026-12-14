-- CreateEnum
CREATE TYPE "ScreeningRecommendation" AS ENUM ('SHORTLIST', 'REJECT', 'HOLD');

-- CreateTable
CREATE TABLE "screening_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "job_id" UUID NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Screening',
    "passing_threshold" INTEGER NOT NULL DEFAULT 70,
    "deadline_at" TIMESTAMP(3),
    "custom_questions" JSON,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "screening_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "screening_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_id" UUID NOT NULL,
    "overall_score" INTEGER NOT NULL DEFAULT 0,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "red_flags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "skill_breakdown" JSON,
    "transcript_highlights" JSON,
    "recommendation" "ScreeningRecommendation",
    "reviewer_note" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "screening_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "screening_templates_job_id_key" ON "screening_templates"("job_id");

-- CreateIndex
CREATE UNIQUE INDEX "screening_reports_application_id_key" ON "screening_reports"("application_id");

-- AddForeignKey
ALTER TABLE "screening_templates" ADD CONSTRAINT "screening_templates_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screening_reports" ADD CONSTRAINT "screening_reports_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "screening_reports" ADD CONSTRAINT "screening_reports_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
