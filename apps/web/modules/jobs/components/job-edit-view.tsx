"use client";

import Link from "next/link";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { JobForm } from "./job-form";

export function JobEditView({ jobId }: { jobId: string }) {
  const jobQuery = trpc.job.manage.get.useQuery({ jobId });
  const organizations = trpc.organization.list.useQuery();

  if (jobQuery.isLoading || organizations.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-64 animate-pulse rounded bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (jobQuery.error) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Role unavailable
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {jobQuery.error.message}
        </p>
        <Button asChild className="mt-5" variant="outline">
          <Link href="/jobs/manage">Back to jobs</Link>
        </Button>
      </div>
    );
  }

  if (organizations.error) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {organizations.error.message}
      </p>
    );
  }

  if (!jobQuery.data) return null;

  const { job } = jobQuery.data;
  const managerOrganizations = (
    organizations.data?.organizations ?? []
  ).filter((organization) => organization.id === job.organizationId);

  return (
    <JobForm
      defaultOrganizationId={job.organizationId}
      initial={job}
      jobId={job.id}
      mode="edit"
      organizations={managerOrganizations.map((organization) => ({
        id: organization.id,
        name: organization.name,
        role: organization.role,
      }))}
    />
  );
}
