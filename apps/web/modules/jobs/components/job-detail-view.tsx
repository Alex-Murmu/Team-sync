import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Clock3,
  Eye,
  MapPin,
  Wallet,
} from "lucide-react";
import { Badge, Button } from "@team-sync/ui";

import type { JsonSerialized, PublicJob } from "@team-sync/types";
import {
  EMPLOYMENT_TYPE_LABEL,
  EXPERIENCE_LEVEL_LABEL,
  WORK_MODE_LABEL,
  companyInitials,
  formatJobDate,
  formatSalary,
  relativeJobDate,
} from "../lib/job";
import { SaveJobButton } from "./save-job-button";

export function JobDetailView({ job }: { job: JsonSerialized<PublicJob> }) {
  const applyPath = `/jobs/${job.slug}/apply`;

  return (
    <div className="space-y-6">
      <Link
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        href="/jobs"
      >
        <ArrowLeft className="size-4" />
        All jobs
      </Link>

      <header className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {job.organization.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={`${job.organization.name} logo`}
              className="size-14 shrink-0 rounded-xl border border-border object-cover"
              src={job.organization.logoUrl}
            />
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted text-lg font-semibold text-foreground">
              {companyInitials(job.organization.name)}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <Link
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
              href={`/jobs?organization=${encodeURIComponent(job.organization.name)}`}
            >
              {job.organization.name}
            </Link>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {job.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" />
                {job.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="size-4" />
                {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-4" />
                {relativeJobDate(job.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="size-4" />
                {job.views} {job.views === 1 ? "view" : "views"}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge variant="secondary">{WORK_MODE_LABEL[job.workMode]}</Badge>
              <Badge variant="outline">
                {EXPERIENCE_LEVEL_LABEL[job.experienceLevel]}
              </Badge>
              <Badge variant="outline">
                {EMPLOYMENT_TYPE_LABEL[job.employmentType]}
              </Badge>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <SaveJobButton jobId={job.id} path={`/jobs/${job.slug}`} />
            <Button asChild size="lg">
              <Link href={applyPath}>Apply now</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <article className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground">
              About the role
            </h2>
            <div className="mt-4 max-w-none space-y-4 text-sm leading-7 whitespace-pre-line text-foreground/90">
              {job.description}
            </div>
          </section>

          {job.requirements ? (
            <section className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold text-foreground">
                What we are looking for
              </h2>
              <div className="mt-4 space-y-4 text-sm leading-7 whitespace-pre-line text-foreground/90">
                {job.requirements}
              </div>
            </section>
          ) : null}

          {job.skills.length > 0 ? (
            <section className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold text-foreground">Skills</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <Link
                    key={skill}
                    href={`/jobs?skill=${encodeURIComponent(skill)}`}
                  >
                    <Badge variant="secondary">{skill}</Badge>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </article>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground">Company</h2>
            </div>
            <p className="mt-3 font-medium text-foreground">
              {job.organization.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Hiring through Team Sync.
            </p>
            {job.organization.website ? (
              <a
                className="mt-3 inline-block text-sm font-medium text-foreground underline underline-offset-4"
                href={job.organization.website}
                rel="noreferrer"
                target="_blank"
              >
                Visit website
              </a>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Role snapshot
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <Row label="Posted" value={formatJobDate(job.publishedAt)} />
              <Row label="Work mode" value={WORK_MODE_LABEL[job.workMode]} />
              <Row label="Type" value={EMPLOYMENT_TYPE_LABEL[job.employmentType]} />
              <Row
                label="Experience"
                value={EXPERIENCE_LEVEL_LABEL[job.experienceLevel]}
              />
            </dl>
            <div className="mt-4">
              <Button asChild className="w-full">
                <Link href={applyPath}>Apply now</Link>
              </Button>
              <Button
                asChild
                className="mt-2 w-full"
                variant="outline"
              >
                <Link href={`/jobs/${job.slug}/scheduling`}>
                  Schedule interviews
                </Link>
              </Button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}
