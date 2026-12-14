import type { Metadata } from "next";

import { fetchPublicJobs } from "@/lib/jobs/api";
import { JobListView } from "@/modules/jobs/components/job-list-view";
import { parseJobFilters } from "@/modules/jobs/lib/filters";

export const metadata: Metadata = {
  title: "Jobs — Team Sync",
  description:
    "Browse published roles from hiring teams on Team Sync. Filter by location, skills, salary and work mode.",
};

export const dynamic = "force-dynamic";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseJobFilters(await searchParams);
  const result = await fetchPublicJobs(filters);

  return (
    <JobListView
      filters={filters}
      result={
        result ?? {
          jobs: [],
          total: 0,
          page: filters.page,
          pageSize: filters.pageSize,
          totalPages: 1,
        }
      }
    />
  );
}
