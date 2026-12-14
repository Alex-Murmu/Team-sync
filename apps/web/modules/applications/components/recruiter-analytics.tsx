"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";

const STATUS_LABEL: Record<string, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
};

const STATUS_VARIANT: Record<string, string> = {
  APPLIED: "default",
  SCREENING: "secondary",
  INTERVIEW: "outline",
  OFFER: "success",
  HIRED: "success",
  REJECTED: "destructive",
};

export function RecruiterAnalytics() {
  const organizations = trpc.organization.list.useQuery();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const managerOrganizations = (
    organizations.data?.organizations ?? []
  ).filter((o) => o.role === "OWNER" || o.role === "ADMIN" || o.role === "RECRUITER");

  const activeOrganization =
    managerOrganizations.find((o) => o.id === selectedId) ??
    managerOrganizations.find((o) => o.isActive) ??
    managerOrganizations[0];

  const analytics = trpc.application.analytics.useQuery(
    { organizationId: activeOrganization?.id ?? "" },
    { enabled: Boolean(activeOrganization) }
  );

  if (organizations.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-64 animate-pulse rounded bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (managerOrganizations.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-8 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          No hiring workspace yet
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a workspace to view analytics.
        </p>
      </div>
    );
  }

  const data = analytics.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Hiring analytics
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your hiring funnel and team performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {managerOrganizations.length > 1 ? (
            <Select
              onValueChange={(value) => setSelectedId(value)}
              value={activeOrganization?.id}
            >
              <SelectTrigger aria-label="Workspace" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {managerOrganizations.map((org) => (
                  <SelectItem key={org.id} value={org.id}>
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
      </div>

      {analytics.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-16 animate-pulse rounded-lg bg-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <StatCard
            label="Total applications"
            value={data?.totalApplications ?? 0}
          />
          <StatCard
            label="Avg. time to hire"
            value={
              !data || data.avgTimeToHire === null
                ? "—"
                : `${data.avgTimeToHire} days`
            }
          />
          <StatCard
            label="Avg. AI score"
            value={
              !data || data.avgAIScore === null ? "—" : `${data.avgAIScore}/100`
            }
          />
          <StatCard
            label="Hired"
            value={data?.funnel.hired ?? 0}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold text-foreground mb-4">
            Funnel conversion
          </h3>
          <div className="space-y-3">
            {[
              { key: "applied", label: "Applied" },
              { key: "screening", label: "Screening" },
              { key: "interviewing", label: "Interview" },
              { key: "offer", label: "Offer" },
              { key: "hired", label: "Hired" },
              { key: "rejected", label: "Rejected" },
            ].map((stage) => {
              const funnel = data?.funnel ?? {};
              const value = funnel[stage.key as keyof typeof funnel] ?? 0;
              const pct = data?.totalApplications
                ? Math.round((value / data.totalApplications) * 100)
                : 0;
              return (
                <div key={stage.key} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{stage.label}</span>
                    <span className="font-medium text-foreground">{value}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full"
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {pct}% of applicants
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold text-foreground mb-4">
            Applications by status
          </h3>
          <div className="space-y-3">
            {Object.entries(data?.byStatus ?? {}).map(([status, count]) => (
              <div
                key={status}
                className="flex items-center justify-between py-2"
              >
                <span className="text-sm text-muted-foreground">
                  {STATUS_LABEL[status] ?? status}
                </span>
                <Badge
                  variant={
                    (
                      STATUS_VARIANT[
                        status as keyof typeof STATUS_VARIANT
                      ] ?? "default"
                    ) as "default" | "secondary" | "outline" | "success" | "warning" | "destructive"
                  }
                >
                  {count}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="font-semibold text-foreground mb-4">
          Top jobs by applications
        </h3>
        <div className="space-y-3">
          {(data?.topJobs ?? []).map((job) => (
            <div key={job.jobId} className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Job #{job.jobId}</span>
              <span className="font-medium text-foreground">
                {job.applications} applications
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="font-semibold text-foreground mb-4">
          Recent hires
        </h3>
        <div className="space-y-3">
          {(data?.recentHires ?? []).map((hire) => (
            <div key={hire.id} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {hire.candidate.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {hire.job.title}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                {new Date(hire.updatedAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
    </div>
  );
}

