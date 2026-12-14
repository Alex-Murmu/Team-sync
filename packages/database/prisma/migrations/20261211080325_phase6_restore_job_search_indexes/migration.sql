-- CreateIndex
CREATE INDEX "jobs_title_trgm_idx" ON "jobs" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "jobs_description_trgm_idx" ON "jobs" USING GIN ("description" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "jobs_requirements_trgm_idx" ON "jobs" USING GIN ("requirements" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "jobs_skills_gin_idx" ON "jobs" USING GIN ("skills");
