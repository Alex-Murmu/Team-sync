import type {
  JobListInput,
  JobListResult,
  JsonSerialized,
  PublicJob,
  TrpcEnvelope,
} from "@team-sync/types";

const API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000";

/**
 * Public pages are server-rendered for SEO, so they call the tRPC HTTP API
 * directly instead of going through the client-side React Query cache.
 */
async function trpcQuery<T>(
  path: string,
  input: unknown,
  init?: RequestInit
): Promise<T | null> {
  const url = new URL(`${API_URL}/trpc/${path}`);
  if (input !== undefined) {
    url.searchParams.set("input", JSON.stringify(input));
  }

  try {
    const response = await fetch(url, {
      cache: "no-store",
      ...init,
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as TrpcEnvelope<T>;
    return payload.result?.data ?? null;
  } catch {
    // The API may be restarting during local development; the page renders an
    // empty state instead of crashing the whole route.
    return null;
  }
}

export async function fetchPublicJobs(input: JobListInput) {
  return trpcQuery<JsonSerialized<JobListResult>>("job.list", input);
}

export async function fetchPublicJob(
  slug: string,
  options: { countView?: boolean } = {}
) {
  return trpcQuery<{ job: JsonSerialized<PublicJob>; saved: boolean }>(
    "job.getBySlug",
    {
      slug,
      ...(options.countView === false ? { countView: false } : {}),
    }
  );
}
