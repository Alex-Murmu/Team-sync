import { TRPCError } from "@trpc/server";
import type { Request } from "express";
import { middleware } from "../trpc";

export type RateLimitOptions = {
  /** Namespaces buckets so signup attempts do not consume the login budget. */
  scope: string;
  windowMs: number;
  max: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

// Per-process memory. Correct for a single API instance; move to Redis when the
// API scales horizontally (the project already runs Redis).
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

function clientKey(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}

function prune(now: number): void {
  if (buckets.size < MAX_KEYS) return;

  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit({ scope, windowMs, max }: RateLimitOptions) {
  return middleware(({ ctx, next }) => {
    const now = Date.now();
    prune(now);

    const key = `${scope}:${clientKey(ctx.req)}`;
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (bucket.count >= max) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((bucket.resetAt - now) / 1_000)
      );

      ctx.res.setHeader("Retry-After", String(retryAfterSeconds));

      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Too many attempts. Try again later.",
      });
    }

    bucket.count += 1;
    return next();
  });
}
