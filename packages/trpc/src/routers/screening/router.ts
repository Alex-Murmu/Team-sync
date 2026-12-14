import {
  screeningReportGetSchema,
  screeningReportReviewSchema,
  screeningStartSchema,
  screeningTemplateCreateSchema,
  screeningTemplateIdSchema,
  screeningTemplateUpdateSchema,
  organizationIdSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { createScreeningTemplateHandler } from "./create.handler";
import { listScreeningTemplatesHandler } from "./list.handler";
import { updateScreeningTemplateHandler } from "./update.handler";
import { deleteScreeningTemplateHandler } from "./delete.handler";
import { startScreeningHandler } from "./start.handler";
import { evaluateScreeningHandler } from "./evaluate.handler";
import { getScreeningReportHandler } from "./get.handler";
import { reviewScreeningReportHandler } from "./review.handler";
import { screeningStatsHandler } from "./stats.handler";

export const screeningRouter = router({
  create: protectedProcedure
    .input(screeningTemplateCreateSchema)
    .mutation(createScreeningTemplateHandler),

  list: protectedProcedure
    .input(organizationIdSchema)
    .query(listScreeningTemplatesHandler),

  update: protectedProcedure
    .input(screeningTemplateUpdateSchema)
    .mutation(updateScreeningTemplateHandler),

  delete: protectedProcedure
    .input(screeningTemplateIdSchema)
    .mutation(deleteScreeningTemplateHandler),

  start: protectedProcedure
    .input(screeningStartSchema)
    .mutation(startScreeningHandler),

  evaluate: protectedProcedure
    .input(screeningReportGetSchema)
    .mutation(evaluateScreeningHandler),

  report: router({
    get: protectedProcedure
      .input(screeningReportGetSchema)
      .query(getScreeningReportHandler),
    review: protectedProcedure
      .input(screeningReportReviewSchema)
      .mutation(reviewScreeningReportHandler),
    stats: protectedProcedure
      .input(organizationIdSchema)
      .query(screeningStatsHandler),
  }),
});
