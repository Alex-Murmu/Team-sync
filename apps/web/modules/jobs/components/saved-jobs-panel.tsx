"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { JobCard } from "./job-card";

export function SavedJobsPanel() {
  const saved = trpc.job.saved.list.useQuery();

  if (saved.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (saved.error) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {saved.error.message}
      </p>
    );
  }

  const jobs = saved.data?.jobs ?? [];

  if (jobs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
          <Bookmark className="size-6 text-muted-foreground" />
        </span>
        <h2 className="mt-4 font-semibold text-foreground">No saved jobs yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Tap the heart on any role to keep it here for later.
        </p>
        <Button asChild className="mt-4" variant="outline">
          <Link href="/jobs">Browse open roles</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Saved jobs</h2>
        <p className="text-sm text-muted-foreground">
          {jobs.length} {jobs.length === 1 ? "role" : "roles"} bookmarked.
          Open a role to apply or remove it from this list.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {jobs.map((job) => (
          <JobCard job={job} key={job.id} />
        ))}
      </div>
    </div>
  );
}
