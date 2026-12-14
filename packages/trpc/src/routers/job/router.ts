import {
  jobCreateSchema,
  jobIdSchema,
  jobListSchema,
  jobSlugSchema,
  jobStatusUpdateSchema,
  jobUpdateSchema,
  organizationIdSchema,
  savedJobSchema,
} from "@team-sync/validators";
import { protectedProcedure, publicProcedure, router } from "../../trpc";
import { createJobHandler } from "./create.handler";
import { deleteJobHandler } from "./delete.handler";
import { getJobBySlugHandler } from "./get.handler";
import { getManagedJobHandler } from "./get-managed.handler";
import { listJobsHandler } from "./list.handler";
import { listManagedJobsHandler } from "./manage-list.handler";
import { listSavedJobIdsHandler } from "./saved/ids.handler";
import { listSavedJobsHandler } from "./saved/list.handler";
import { toggleSavedJobHandler } from "./saved/toggle.handler";
import { updateJobStatusHandler } from "./status.handler";
import { updateJobHandler } from "./update.handler";

const savedJobsRouter = router({
  list: protectedProcedure.query(listSavedJobsHandler),
  ids: protectedProcedure.query(listSavedJobIdsHandler),
  toggle: protectedProcedure
    .input(savedJobSchema)
    .mutation(toggleSavedJobHandler),
});

const manageRouter = router({
  list: protectedProcedure
    .input(organizationIdSchema)
    .query(listManagedJobsHandler),
  get: protectedProcedure.input(jobIdSchema).query(getManagedJobHandler),
});

export const jobRouter = router({
  list: publicProcedure.input(jobListSchema).query(listJobsHandler),
  getBySlug: publicProcedure.input(jobSlugSchema).query(getJobBySlugHandler),

  manage: manageRouter,
  create: protectedProcedure.input(jobCreateSchema).mutation(createJobHandler),
  update: protectedProcedure.input(jobUpdateSchema).mutation(updateJobHandler),
  status: protectedProcedure
    .input(jobStatusUpdateSchema)
    .mutation(updateJobStatusHandler),
  delete: protectedProcedure.input(jobIdSchema).mutation(deleteJobHandler),

  saved: savedJobsRouter,
});
