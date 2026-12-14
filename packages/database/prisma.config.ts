import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { defineConfig, env } from "prisma/config";

// The workspace keeps a single .env at the repo root. Prisma CLI runs from this
// package, and v7 no longer auto-loads .env, so point dotenv at the root file.
const packageDir = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: resolve(packageDir, "../../.env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
