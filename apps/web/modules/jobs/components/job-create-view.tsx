"use client";

import Link from "next/link";
import { Building2 } from "lucide-react";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { isManagerRole } from "../lib/job";
import { JobForm } from "./job-form";

export function JobCreateView() {
  const organizations = trpc.organization.list.useQuery();

  if (organizations.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-64 animate-pulse rounded bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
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

  const managerOrganizations = (organizations.data?.organizations ?? []).filter(
    (organization) => isManagerRole(organization.role)
  );

  if (managerOrganizations.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-8 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
          <Building2 className="size-6 text-muted-foreground" />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          Create a workspace first
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Jobs belong to a hiring workspace. Create one, or ask an owner to give
          you a recruiter seat.
        </p>
        <Button asChild className="mt-5">
          <Link href="/settings/organization">Go to workspace settings</Link>
        </Button>
      </div>
    );
  }

  const active =
    managerOrganizations.find((organization) => organization.isActive) ??
    managerOrganizations[0]!;

  return (
    <JobForm
      defaultOrganizationId={active.id}
      mode="create"
      organizations={managerOrganizations.map((organization) => ({
        id: organization.id,
        name: organization.name,
        role: organization.role,
      }))}
    />
  );
}
