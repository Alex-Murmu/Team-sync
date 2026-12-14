import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Badge } from "@team-sync/ui";

import type { JobCard as JobCardModel, JsonSerialized } from "@team-sync/types";
import {
  EMPLOYMENT_TYPE_LABEL,
  EXPERIENCE_LEVEL_LABEL,
  WORK_MODE_LABEL,
  companyInitials,
  formatSalary,
  jobExcerpt,
  relativeJobDate,
} from "../lib/job";
import { SaveJobButton } from "./save-job-button";

export function JobCard({ job }: { job: JsonSerialized<JobCardModel> }) {
  const href = `/jobs/${job.slug}`;

  return (
    <article className="group flex flex-col gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-foreground/25">
      <div className="flex items-start gap-3">
        {job.organization.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={`${job.organization.name} logo`}
            className="size-11 shrink-0 rounded-lg border border-border object-cover"
            src={job.organization.logoUrl}
          />
        ) : (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-semibold text-foreground">
            {companyInitials(job.organization.name)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">
            {job.organization.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {relativeJobDate(job.publishedAt)}
          </p>
        </div>

        <SaveJobButton compact jobId={job.id} path={href} />
      </div>

      <div>
        <h3 className="text-lg leading-snug font-semibold tracking-tight text-foreground">
          <Link className="hover:underline" href={href}>
            {job.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {jobExcerpt(job.description)}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">{WORK_MODE_LABEL[job.workMode]}</Badge>
        <Badge variant="outline">
          {EXPERIENCE_LEVEL_LABEL[job.experienceLevel]}
        </Badge>
        <Badge variant="outline">
          {EMPLOYMENT_TYPE_LABEL[job.employmentType]}
        </Badge>
      </div>

      <div className="mt-auto space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-medium text-foreground">
            {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin className="size-3.5" />
            {job.location}
          </span>
        </div>

        {job.skills.length > 0 ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {job.skills.join(" · ")}
          </p>
        ) : null}

        <Link
          className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
          href={href}
        >
          View role
          <ArrowUpRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
