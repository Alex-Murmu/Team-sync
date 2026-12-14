import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@team-sync/config";
import {
  Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { PrismaClient } from "./generated/prisma/client";

declare global {
  // Reuse a single pool/client across hot reloads in development.
  var __teamSyncPool: Pool | undefined;
  var __teamSyncPrisma: PrismaClient | undefined;
}

export const pool: Pool =
  globalThis.__teamSyncPool ??
  new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

pool.on("error", (error) => {
  console.error("[database] unexpected pool error:", error.message);
});

/**
 * Prisma ORM 7 has no Rust query engine: it talks to Postgres through a driver
 * adapter. Handing the adapter the same `pg` pool means Prisma queries and the
 * raw SQL helpers below share one set of connections instead of two.
 */
export const prisma: PrismaClient =
  globalThis.__teamSyncPrisma ??
  new PrismaClient({ adapter: new PrismaPg(pool) });

if (env.NODE_ENV !== "production") {
  globalThis.__teamSyncPool = pool;
  globalThis.__teamSyncPrisma = prisma;
}

export {
  Prisma,
  UserRole,
  OrganizationRole,
  InvitationStatus,
} from "./generated/prisma/client";
export type { PrismaClient } from "./generated/prisma/client";

/** Escape hatch for SQL Prisma cannot express (e.g. pgvector operators). */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function withClient<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();

  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function healthCheck(): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true, message: "database reachable" };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "unknown database error",
    };
  }
}

export async function closeDatabase(): Promise<void> {
  await prisma.$disconnect();
  await pool.end();
}
