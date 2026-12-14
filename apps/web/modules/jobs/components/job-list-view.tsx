import Link from "next/link";
import { BriefcaseBusiness, Search } from "lucide-react";
import { Badge, Button, Input } from "@team-sync/ui";

import type {
  JobListInput,
  JobListResult,
  JsonSerialized,
} from "@team-sync/types";
import {
  EMPLOYMENT_TYPE_LABEL,
  EXPERIENCE_LEVEL_LABEL,
  WORK_MODE_LABEL,
} from "../lib/job";
import { hasActiveFilters, jobsHref } from "../lib/filters";
import { JobCard } from "./job-card";
import { JobFilters } from "./job-filters";

export function JobListView({
  filters,
  result,
}: {
  filters: JobListInput;
  result: JsonSerialized<JobListResult>;
}) {
  const active = hasActiveFilters(filters);
  const start = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const end = Math.min(result.page * result.pageSize, result.total);

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Open roles
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Find work that fits
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Browse published roles from hiring teams on Team Sync. Filter by
              location, skills, salary and how you want to work.
            </p>

            <form
              action="/jobs"
              className="mt-5 flex flex-col gap-2 sm:flex-row"
              method="get"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search jobs"
                  className="pl-9"
                  defaultValue={filters.q}
                  name="q"
                  placeholder="Search role, skill or company"
                />
              </div>
              <Button type="submit">Search</Button>
            </form>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:justify-items-end">
            <Stat label="Open roles" value={result.total} />
            <Stat
              label="Remote"
              value={
                result.jobs.filter((job) => job.workMode === "REMOTE").length
              }
            />
            <Stat
              label="Companies"
              value={
                new Set(result.jobs.map((job) => job.organization.id)).size
              }
            />
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <JobFilters filters={filters} />
        </aside>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {result.total === 0
                  ? "No roles found"
                  : `${result.total} ${result.total === 1 ? "role" : "roles"}`}
              </h2>
              {result.total > 0 ? (
                <p className="text-sm text-muted-foreground">
                  Showing {start}–{end} of {result.total}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Try widening your filters or clearing the search.
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border p-1">
              <Link
                className={`rounded-md px-3 py-1.5 text-sm ${
                  filters.sort === "recent"
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                href={jobsHref({ ...filters, sort: "recent" }, { page: 1 })}
              >
                Newest
              </Link>
              <Link
                className={`rounded-md px-3 py-1.5 text-sm ${
                  filters.sort === "salary"
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                href={jobsHref({ ...filters, sort: "salary" }, { page: 1 })}
              >
                Salary
              </Link>
            </div>
          </div>

          {active ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Active filters:</span>
              {filters.q ? <Badge variant="outline">“{filters.q}”</Badge> : null}
              {filters.location ? (
                <Badge variant="outline">{filters.location}</Badge>
              ) : null}
              {filters.workMode ? (
                <Badge variant="outline">
                  {WORK_MODE_LABEL[filters.workMode]}
                </Badge>
              ) : null}
              {filters.experienceLevel ? (
                <Badge variant="outline">
                  {EXPERIENCE_LEVEL_LABEL[filters.experienceLevel]}
                </Badge>
              ) : null}
              {filters.employmentType ? (
                <Badge variant="outline">
                  {EMPLOYMENT_TYPE_LABEL[filters.employmentType]}
                </Badge>
              ) : null}
              {filters.salaryMin !== undefined ? (
                <Badge variant="outline">
                  ≥ {filters.salaryMin.toLocaleString()}
                </Badge>
              ) : null}
              {filters.skills.map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
              <Link
                className="font-medium text-foreground underline underline-offset-4"
                href="/jobs"
              >
                Clear all
              </Link>
            </div>
          ) : null}

          {result.jobs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
                <BriefcaseBusiness className="size-6 text-muted-foreground" />
              </span>
              <h3 className="mt-4 font-semibold text-foreground">
                Nothing matches yet
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Adjust the filters on the left, or browse every open role.
              </p>
              <Link className="mt-4 inline-block" href="/jobs">
                <Button variant="outline">Browse all roles</Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {result.jobs.map((job) => (
                <JobCard job={job} key={job.id} />
              ))}
            </div>
          )}

          {result.totalPages > 1 ? (
            <nav
              aria-label="Job results pages"
              className="flex items-center justify-between gap-3 pt-2"
            >
              {result.page > 1 ? (
                <Link
                  href={jobsHref(filters, { page: result.page - 1 })}
                  className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                >
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-sm text-muted-foreground">
                Page {result.page} of {result.totalPages}
              </span>
              {result.page < result.totalPages ? (
                <Link
                  href={jobsHref(filters, { page: result.page + 1 })}
                  className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Next →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-background px-3 py-4 text-center">
      <p className="text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
