import { Queue } from "bullmq";
import IORedis from "ioredis";
import { env } from "@team-sync/config";
import type { JobName, JobPayloadMap } from "@team-sync/types";

export const QUEUE_NAME = "team-sync";

let connection: IORedis | undefined;
let queue:
  | Queue<JobPayloadMap[JobName], unknown, JobName>
  | undefined;

/** Lazily created so importing this package never opens a Redis socket. */
export function getQueue(): Queue<JobPayloadMap[JobName], unknown, JobName> {
  if (!queue) {
    connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
    connection.on("error", (error) => {
      console.error("[queue] redis error:", error.message);
    });

    queue = new Queue<JobPayloadMap[JobName], unknown, JobName>(QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5_000 },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    });
  }

  return queue;
}

export async function enqueue<K extends JobName>(
  name: K,
  data: JobPayloadMap[K]
): Promise<void> {
  await getQueue().add(name, data);
}

export async function closeQueue(): Promise<void> {
  await queue?.close();
  await connection?.quit();
  queue = undefined;
  connection = undefined;
}
