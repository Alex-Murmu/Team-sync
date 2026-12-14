import "dotenv/config";

import { Queue, Worker, type Job } from "bullmq";
import IORedis from "ioredis";
import { env } from "@team-sync/config";
import type { JobName, JobPayloadMap } from "@team-sync/types";
import { evaluateInterviewJob } from "./jobs/evaluate-interview";
import { parseResumeJob } from "./jobs/parse-resume";

const connectionOptions = { maxRetriesPerRequest: null };

function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message ? `${error.name}: ${error.message}` : error.name;
  }

  return String(error);
}

let lastRedisErrorAt = 0;

function logRedisError(context: string) {
  return (error: unknown) => {
    const now = Date.now();

    // Avoid flooding the console while Redis is unavailable.
    if (now - lastRedisErrorAt < 5_000) {
      return;
    }

    lastRedisErrorAt = now;
    console.error(`[worker] ${context} redis error: ${describeError(error)}`);
  };
}

const queueConnection = new IORedis(env.REDIS_URL, connectionOptions);
queueConnection.on("error", logRedisError("queue"));

const workerConnection = new IORedis(env.REDIS_URL, connectionOptions);
workerConnection.on("error", logRedisError("worker"));

export const teamSyncQueue = new Queue<
  JobPayloadMap[JobName],
  unknown,
  JobName
>("team-sync", { connection: queueConnection });

async function processJob(
  job: Job<JobPayloadMap[JobName], unknown, JobName>
): Promise<unknown> {
  console.log(`[worker] processing "${job.name}" job ${job.id}`, job.data);

  switch (job.name) {
    case "sync-team": {
      // TODO: synchronize team data with the database or external provider.
      return { synced: true };
    }
    case "send-invite": {
      // TODO: send the invitation email.
      return { sent: true };
    }
    case "cleanup": {
      // TODO: clean up stale records.
      return { cleaned: true };
    }
    case "parse-resume": {
      return parseResumeJob((job.data as JobPayloadMap["parse-resume"]).resumeId);
    }
    case "evaluate-interview": {
      return evaluateInterviewJob(
        (job.data as JobPayloadMap["evaluate-interview"]).interviewId
      );
    }
    case "send-email": {
      // Phase 4 adds invitations; logging keeps the queue contract usable.
      console.log("[worker] send-email placeholder", job.data);
      return { sent: true };
    }
    default: {
      throw new Error(`Unknown job type: ${job.name}`);
    }
  }
}

export const teamSyncWorker = new Worker<
  JobPayloadMap[JobName],
  unknown,
  JobName
>("team-sync", processJob, { connection: workerConnection });

teamSyncWorker.on("completed", (job) => {
  console.log(`[worker] job ${job.id} (${job.name}) completed`);
});

teamSyncWorker.on("failed", (job, error) => {
  console.error(`[worker] job ${job?.id} (${job?.name}) failed:`, error.message);
});

let lastWorkerErrorAt = 0;

teamSyncWorker.on("error", (error) => {
  const now = Date.now();

  if (now - lastWorkerErrorAt < 5_000) {
    return;
  }

  lastWorkerErrorAt = now;
  console.error(`[worker] worker error: ${describeError(error)}`);
});

console.log(
  `[worker] listening on queue "team-sync" (redis: ${env.REDIS_URL})`
);

async function shutdown(signal: string): Promise<void> {
  console.log(`[worker] received ${signal}, shutting down...`);

  await Promise.allSettled([
    teamSyncWorker.close(),
    teamSyncQueue.close(),
    queueConnection.quit(),
    workerConnection.quit(),
  ]);

  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
