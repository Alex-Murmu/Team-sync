import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import type { JsonSerialized } from "@team-sync/types";
import { echoSchema } from "@team-sync/validators";
import { applicationRouter } from "./routers/application/router";
import { authRouter } from "./routers/auth/router";
import { interviewRouter } from "./routers/interview/router";
import { jobRouter } from "./routers/job/router";
import { organizationRouter } from "./routers/organization/router";
import { profileRouter } from "./routers/profile/router";
import { resumeRouter } from "./routers/resume/router";
import { screeningRouter } from "./routers/screening/router";
import { notificationRouter } from "./routers/notification/router";
import { publicProcedure, router } from "./trpc";

export {createContext,type AuthedContext,type Context,} from "./context";
export {middleware,protectedProcedure,publicProcedure,router,} from "./trpc";

export const appRouter = router({
  health: publicProcedure.query(() => ({
    status: "ok",
    timeStamp: new Date().toISOString(),
  })),

  echo: publicProcedure.input(echoSchema).query(({ input }) => ({
    message: input.message,
    length: input.message.length,
  })),

  auth: authRouter,
  profile: profileRouter,
  resume: resumeRouter,
  interview: interviewRouter,
  organization: organizationRouter,
  job: jobRouter,
  application: applicationRouter,
  screening: screeningRouter,
  notification: notificationRouter,
});

export type AppRouter = typeof appRouter;
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
export type SerializedRouterOutputs = JsonSerialized<RouterOutputs>;
