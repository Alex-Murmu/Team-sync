import type { AppErrorCode } from "@team-sync/types";

/**
 * Domain error shared by every service package. Keeping the tRPC layer out of
 * this file means the same error can cross the API, worker and tests without
 * pulling transport code into the domain.
 */
export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    message: string
  ) {
    super(message);
    this.name = "AppError";
  }
}
