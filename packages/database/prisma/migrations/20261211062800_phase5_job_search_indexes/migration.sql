-- Keyword and skill search for the public job board.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "jobs_title_trgm_idx" ON "jobs" USING gin ("title" gin_trgm_ops);
CREATE INDEX "jobs_description_trgm_idx" ON "jobs" USING gin ("description" gin_trgm_ops);
CREATE INDEX "jobs_requirements_trgm_idx" ON "jobs" USING gin ("requirements" gin_trgm_ops);
CREATE INDEX "jobs_skills_gin_idx" ON "jobs" USING gin ("skills");
