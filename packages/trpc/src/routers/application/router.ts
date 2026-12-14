import {
  applicationCreateSchema,
  applicationIdSchema,
  applicationListSchema,
  applicationStatusUpdateSchema,
  jobRecommendationSchema,
  organizationIdSchema,
  skillGapAnalysisSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { createApplicationHandler } from "./create.handler";
import { getApplicationHandler } from "./get.handler";
import { listMyApplicationsHandler } from "./list-mine.handler";
import { listOrganizationApplicationsHandler } from "./list-org.handler";
import { applicationStatsHandler } from "./stats.handler";
import { updateApplicationStatusHandler } from "./status.handler";
import { recommendJobsHandler } from "./recommend.handler";
import { skillGapAnalysisHandler } from "./skill-gap.handler";
import { recruiterAnalyticsHandler } from "./analytics.handler";

export const applicationRouter = router({
  create: protectedProcedure
    .input(applicationCreateSchema)
    .mutation(createApplicationHandler),

  mine: protectedProcedure
    .input(applicationListSchema)
    .query(listMyApplicationsHandler),

  get: protectedProcedure
    .input(applicationIdSchema)
    .query(getApplicationHandler),

  status: protectedProcedure
    .input(applicationStatusUpdateSchema)
    .mutation(updateApplicationStatusHandler),

  recommend: protectedProcedure
    .input(jobRecommendationSchema)
    .query(recommendJobsHandler),

  skillGap: protectedProcedure
    .input(skillGapAnalysisSchema)
    .query(skillGapAnalysisHandler),

  analytics: protectedProcedure
    .input(organizationIdSchema)
    .query(recruiterAnalyticsHandler),

  org: router({
    list: protectedProcedure
      .input(organizationIdSchema.and(applicationListSchema))
      .query(listOrganizationApplicationsHandler),
    stats: protectedProcedure
      .input(organizationIdSchema)
      .query(applicationStatsHandler),
  }),
});
