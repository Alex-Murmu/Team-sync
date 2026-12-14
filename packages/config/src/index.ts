import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1).default("postgresql://postgres:postgres@localhost:5432/team_sync"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  JWT_SECRET: z.string().min(1).default("team-sync-dev-secret"),
  JWT_EXPIRES_IN: z.string().min(1).default("7d"),
  MINIO_ENDPOINT: z.string().min(1).default("http://localhost:9000"),
  MINIO_ROOT_USER: z.string().min(1).default("minioadmin"),
  MINIO_ROOT_PASSWORD: z.string().min(1).default("minioadmin"),
  MINIO_BUCKET: z.string().min(1).default("team-sync"),
  S3_REGION: z.string().min(1).default("us-east-1"),
  /** Browser-reachable base URL for public objects (avatars, logos). */
  S3_PUBLIC_URL: z
    .string()
    .min(1)
    .default("http://localhost:9000/team-sync"),
  // Optional OpenAI-compatible LLM. Leave unset to use the deterministic
  // fallbacks in @team-sync/ai (no API key, no cost).
  LLM_BASE_URL: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().default("gpt-4o-mini"),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join(", ");

  throw new Error(`Invalid environment variables: ${details}`);
}

export const env: Env = parsed.data;
