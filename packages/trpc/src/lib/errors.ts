import { AppError } from "@team-sync/errors";
import type { AppErrorCode } from "@team-sync/types";
import { TRPCError } from "@trpc/server";

/** Domain code -> transport code. tRPC turns these into real HTTP statuses. */
const TRPC_CODE_BY_APP_CODE: Record<AppErrorCode, TRPCError["code"]> = {
  EMAIL_TAKEN: "CONFLICT",
  INVALID_CREDENTIALS: "UNAUTHORIZED",
  PASSWORD_TOO_LONG: "BAD_REQUEST",
  ROLE_CHANGE_FORBIDDEN: "FORBIDDEN",
  AVATAR_INVALID: "BAD_REQUEST",
  AVATAR_NOT_FOUND: "NOT_FOUND",
  NOT_FOUND: "NOT_FOUND",
  SKILL_EXISTS: "CONFLICT",
  INTERVIEW_STATE: "BAD_REQUEST",
  INTERVIEW_NO_ANSWERS: "BAD_REQUEST",
  FORBIDDEN: "FORBIDDEN",
  SLUG_TAKEN: "CONFLICT",
  ALREADY_MEMBER: "CONFLICT",
  INVITATION_INVALID: "BAD_REQUEST",
  INVITATION_EXPIRED: "BAD_REQUEST",
  LAST_OWNER: "BAD_REQUEST",
  DEPARTMENT_EXISTS: "CONFLICT",
  CONFLICT: "CONFLICT",
  BAD_REQUEST: "BAD_REQUEST",
};

export function toTRPCError(error: unknown): TRPCError {
  if (error instanceof AppError) {
    return new TRPCError({
      code: TRPC_CODE_BY_APP_CODE[error.code],
      message: error.message,
      // The error formatter reads this to expose `appCode` to clients.
      cause: error,
    });
  }

  if (error instanceof TRPCError) {
    return error;
  }

  return new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Something went wrong",
    cause: error,
  });
}
