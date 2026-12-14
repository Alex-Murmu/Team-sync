"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@team-sync/ui";

import type { JsonSerialized, PublicJob } from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import { formatJobDate, formatSalary } from "@/modules/jobs/lib/job";

export function ApplyForm({ job }: { job: JsonSerialized<PublicJob> }) {
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState("");

  const utils = trpc.useUtils();
  const resumes = trpc.resume.list.useQuery();
  const create = trpc.application.create.useMutation({
    onSuccess() {
      utils.application.mine.invalidate();
      utils.job.list.invalidate();
    },
  });

  const pending = create.isPending;
  const error = create.error?.message ?? "";

  if (resumes.isLoading || resumes.error) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {resumes.error?.message ?? "Loading your resumes…"}
      </p>
    );
  }

  const resumeList = resumes.data?.resumes ?? [];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="font-medium text-foreground">
            {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            {job.experienceLevel} · {job.employmentType}
          </span>
        </div>
        <h2 className="text-lg font-semibold text-foreground mb-2">
          Apply to {job.title}
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          {job.description.slice(0, 220)}…
        </p>
        <p className="text-xs text-muted-foreground">
          {job.organization.name} · {job.location} · {formatJobDate(
            job.publishedAt
          )}
        </p>
      </div>

      {resumeList.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <h3 className="font-semibold text-foreground">No resume on file</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload a resume first so you can attach it to your application.
          </p>
          <Link className="mt-4 inline-block" href="/settings/profile">
            <Button variant="outline">Add a resume</Button>
          </Link>
        </div>
      ) : (
        <form
          className="space-y-5 rounded-xl border border-border bg-card p-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (!resumeId) return;
            create.mutate({
              jobId: job.id,
              resumeId,
              coverNote,
            });
          }}
        >
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground block">
              Attach a resume
            </label>
            <select
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onChange={(event) => setResumeId(event.target.value)}
              value={resumeId ?? ""}
            >
              <option value="">Choose a resume</option>
              {resumeList.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.fileName}
                  {resume.status === "PARSED" ? " (parsed)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground block">
              Cover note (optional)
            </label>
            <textarea
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              maxLength={5000}
              onChange={(event) => setCoverNote(event.target.value)}
              placeholder="Why are you interested in this role?…"
              rows={5}
              value={coverNote}
            />
            <p className="text-xs text-muted-foreground">
              Max 5,000 characters. Keep it short and specific.
            </p>
          </div>

          {error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button
            disabled={pending || !resumeId}
            type="submit"
            className="w-full"
          >
            {pending ? "Submitting…" : "Submit application"}
          </Button>
        </form>
      )}

      <Link
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        href={`/jobs/${job.slug}`}
      >
        ← Back to role
      </Link>
    </div>
  );
}
