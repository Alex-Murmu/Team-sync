"use client";

import Link from "next/link";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import {
  formatSalary,
  formatJobDate,
  companyInitials,
} from "@/modules/jobs/lib/job";

export function JobRecommendations() {
  const recommendations = trpc.application.recommend.useQuery({
    limit: 10,
  });

  if (recommendations.isLoading) {
    return (
      <div className="space-y-3 p-6">
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (recommendations.error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {recommendations.error.message}
      </div>
    );
  }

  const list = recommendations.data?.recommendations ?? [];

  if (list.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <h3 className="font-semibold text-foreground">No recommendations yet</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Upload a parsed resume or add skills to your profile to get personalized
          job recommendations.
        </p>
        <Link className="mt-4 inline-block" href="/settings/profile">
          <Button variant="outline">Complete your profile</Button>
        </Link>
        <Link className="mt-3 inline-block" href="/jobs">
          <Button>Browse all jobs</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Recommended for you
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Roles matched to your skills and experience.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((rec) => (
          <JobRecommendationCard
            key={rec.job.id}
            recommendation={rec}
          />
        ))}
      </div>
    </div>
  );
}

function JobRecommendationCard({
  recommendation,
}: {
  recommendation: {
    job: {
      id: string;
      title: string;
      slug: string;
      organization: { id: string; name: string };
      skills: string[];
      employmentType: string;
      experienceLevel: string;
      workMode: string;
      location: string;
      salaryMin: number | null;
      salaryMax: number | null;
      salaryCurrency: string;
      publishedAt: string | null;
    };
    score: number;
    reason: string;
  };
}) {
  const { job } = recommendation;
  const scorePercent = Math.round((recommendation.score ?? 0) * 100);

  return (
    <article className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-semibold text-foreground">
            {companyInitials(job.organization.name)}
          </span>
          <Badge variant="secondary">
            {Math.max(0, Math.min(100, scorePercent))}% match
          </Badge>
        </div>
        <Link
          className="text-sm font-medium text-foreground hover:underline"
          href={`/jobs/${job.slug}`}
        >
          View role
        </Link>
      </div>

      <div className="mt-4">
        <p className="text-sm font-medium text-foreground">
          {job.title}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {job.organization.name}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">
          {job.workMode}
        </Badge>
        <Badge variant="outline">
          {job.employmentType}
        </Badge>
        <Badge variant="outline">
          {job.experienceLevel}
        </Badge>
      </div>

      <div className="mt-3 flex items-center gap-2 text-sm">
        <span className="font-medium text-foreground">
          {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
        </span>
        <span className="text-muted-foreground">
          · {job.location}
        </span>
      </div>

      <div className="mt-3">
        <p className="text-xs text-muted-foreground mb-2">
          Skills: {job.skills.slice(0, 5).join(", ")}
          {job.skills.length > 5 ? ` +${job.skills.length - 5}` : ""}
        </p>
        <p className="text-xs text-muted-foreground">
          {recommendation.reason} · {formatJobDate(job.publishedAt)}
        </p>
      </div>
    </article>
  );
}
