import { AppError } from "@team-sync/errors";
import { initTRPC, TRPCError } from "@trpc/server";
import type { Context } from "./context";

const t = initTRPC.context<Context>().create({
  errorFormatter({ shape, error }) {
    // `code` is the transport-level tRPC code (CONFLICT, UNAUTHORIZED, ...).
    // `appCode` carries the domain code (EMAIL_TAKEN, ...) so clients never
    // have to match on human-readable messages.
    const appCode =
      error.cause instanceof AppError ? error.cause.code : undefined;

    return {
      ...shape,
      data: {
        ...shape.data,
        appCode,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const middleware = t.middleware;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
    });
  }

  return next({ ctx: { user: ctx.user } });
});
