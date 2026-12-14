"use client";

import Link from "next/link";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { formatJobDate } from "@/modules/jobs/lib/job";

const STATUS_LABEL: Record<string, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "success" | "warning" | "destructive"> = {
  APPLIED: "default",
  SCREENING: "secondary",
  INTERVIEW: "outline",
  OFFER: "success",
  HIRED: "success",
  REJECTED: "destructive",
};

const APPLICATION_STATUSES = [
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
] as const;

export function MyApplications() {
  const applications = trpc.application.mine.useQuery({});

  if (applications.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (applications.error) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {applications.error.message}
      </p>
    );
  }

  const list = applications.data?.applications ?? [];

  if (list.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <h2 className="font-semibold text-foreground">No applications yet</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Apply to a published role and track its progress here.
        </p>
        <Button asChild className="mt-4" variant="outline">
          <Link href="/jobs">Browse open roles</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          My applications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {list.length} application{list.length === 1 ? "" : "s"} tracked.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-3 text-sm font-semibold text-foreground">
                Role
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-foreground">
                Company
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-foreground">
                Status
              </th>
              <th className="px-4 py-3 text-sm font-semibold text-foreground">
                Applied
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((application) => (
              <tr key={application.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link
                    className="font-medium text-foreground hover:underline"
                    href={`/jobs/${application.job.slug}`}
                  >
                    {application.job.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {application.job.organization.name}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={STATUS_VARIANT[application.status]}>
                    {STATUS_LABEL[application.status]}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {formatJobDate(application.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {APPLICATION_STATUSES.map((status) => (
          <Link
            key={status}
            className={`px-3 py-1.5 rounded-md text-sm ${
              list.some((a) => a.status === status)
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            href="/applications"
          >
            {STATUS_LABEL[status]}
          </Link>
        ))}
      </div>
    </div>
  );
}
