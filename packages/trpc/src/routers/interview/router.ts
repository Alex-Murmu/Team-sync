import {
  idSchema,
  interviewAnswerSchema,
  interviewCreateSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { saveInterviewAnswerHandler } from "./answer.handler";
import { completeInterviewHandler } from "./complete.handler";
import { createInterviewHandler } from "./create.handler";
import { deleteInterviewHandler } from "./delete.handler";
import { getInterviewHandler } from "./get.handler";
import { listInterviewsHandler } from "./list.handler";
import { regenerateInterviewHandler } from "./regenerate.handler";
import { startInterviewHandler } from "./start.handler";
import { getInterviewStatsHandler } from "./stats.handler";
import { interviewSchedulingRouter } from "./scheduling.router";

export const interviewRouter = router({
  list: protectedProcedure.query(listInterviewsHandler),
  stats: protectedProcedure.query(getInterviewStatsHandler),
  get: protectedProcedure.input(idSchema).query(getInterviewHandler),
  scheduling: interviewSchedulingRouter,

  create: protectedProcedure
    .input(interviewCreateSchema)
    .mutation(createInterviewHandler),
  start: protectedProcedure
    .input(idSchema)
    .mutation(startInterviewHandler),
  answer: protectedProcedure
    .input(interviewAnswerSchema)
    .mutation(saveInterviewAnswerHandler),
  complete: protectedProcedure
    .input(idSchema)
    .mutation(completeInterviewHandler),
  regenerate: protectedProcedure
    .input(idSchema)
    .mutation(regenerateInterviewHandler),
  delete: protectedProcedure
    .input(idSchema)
    .mutation(deleteInterviewHandler),
});
