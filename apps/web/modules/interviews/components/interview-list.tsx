"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Progress } from "@team-sync/ui";

import type { InterviewListEntry, JsonSerialized } from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import {
  DIFFICULTY_LABEL,
  STATUS_LABEL,
  STATUS_VARIANT,
  formatDate,
  scoreLabel,
} from "../lib/interview";

export function InterviewListView() {
  const utils = trpc.useUtils();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const list = trpc.interview.list.useQuery();
  const stats = trpc.interview.stats.useQuery();

  const remove = trpc.interview.delete.useMutation({
    onSuccess() {
      setPendingDelete(null);
      utils.interview.list.invalidate();
      utils.interview.stats.invalidate();
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Practice studio
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            Mock interviews
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Rehearse with an AI interviewer that reads your resume, asks tailored
            questions and gives you a structured scorecard.
          </p>
        </div>
        <Link href="/interviews/new">
          <Button>New interview</Button>
        </Link>
      </div>

      {stats.data && stats.data.stats.completed > 0 ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Completed"
            value={String(stats.data.stats.completed)}
            hint="evaluated sessions"
          />
          <StatCard
            label="Average score"
            value={
              stats.data.stats.averageScore === null
                ? "—"
                : `${stats.data.stats.averageScore}`
            }
            hint={scoreLabel(stats.data.stats.averageScore)}
          />
          <StatCard
            label="Personal best"
            value={
              stats.data.stats.bestScore === null
                ? "—"
                : `${stats.data.stats.bestScore}`
            }
            hint={scoreLabel(stats.data.stats.bestScore)}
          />
        </div>
      ) : null}

      <section className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-semibold text-foreground">History</h2>
          {list.data ? (
            <span className="text-sm text-muted-foreground">
              {list.data.interviews.length} session
              {list.data.interviews.length === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        {list.isLoading ? (
          <div className="space-y-3 p-6">
            <div className="h-16 animate-pulse rounded-lg bg-muted" />
            <div className="h-16 animate-pulse rounded-lg bg-muted" />
          </div>
        ) : list.error ? (
          <p className="px-6 py-8 text-sm text-destructive" role="alert">
            {list.error.message}
          </p>
        ) : list.data?.interviews.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="divide-y divide-border">
            {list.data?.interviews.map((interview) => (
              <InterviewRow
                busy={remove.isPending && pendingDelete === interview.id}
                interview={interview}
                key={interview.id}
                onDelete={() => {
                  if (pendingDelete === interview.id) {
                    remove.mutate({ id: interview.id });
                  } else {
                    setPendingDelete(interview.id);
                  }
                }}
                onCancelDelete={() => setPendingDelete(null)}
                pendingDelete={pendingDelete === interview.id}
              />
            ))}
          </ul>
        )}

        {remove.error ? (
          <p className="border-t border-border px-6 py-3 text-sm text-destructive">
            {remove.error.message}
          </p>
        ) : null}
      </section>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-semibold text-foreground">Make practice count</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload a parsed resume in your profile first: the interviewer retrieves
          the most relevant chunks to ask about your real projects, then scores
          technical accuracy, clarity and depth.
        </p>
        <Link className="mt-4 inline-block" href="/settings/profile">
          <Button variant="outline">Update profile context</Button>
        </Link>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function InterviewRow({
  interview,
  pendingDelete,
  busy,
  onDelete,
  onCancelDelete,
}: {
  interview: JsonSerialized<InterviewListEntry>;
  pendingDelete: boolean;
  busy: boolean;
  onDelete: () => void;
  onCancelDelete: () => void;
}) {
  const progress =
    interview.questionTotal === 0
      ? 0
      : Math.round((interview.answered / interview.questionTotal) * 100);

  return (
    <li className="flex flex-wrap items-center gap-4 px-6 py-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            className="truncate font-medium text-foreground underline-offset-4 hover:underline"
            href={`/interviews/${interview.id}`}
          >
            {interview.targetRole}
          </Link>
          <Badge variant={STATUS_VARIANT[interview.status]}>
            {STATUS_LABEL[interview.status]}
          </Badge>
          <Badge variant="secondary">
            {DIFFICULTY_LABEL[interview.difficulty]}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatDate(interview.createdAt)} · {interview.durationMinutes} min ·{" "}
          {interview.answered}/{interview.questionTotal} answered
        </p>
        <Progress className="mt-3 max-w-xs" value={progress} />
      </div>

      <div className="text-right">
        <p className="text-2xl font-semibold tabular-nums text-foreground">
          {interview.overallScore ?? "—"}
        </p>
        <p className="text-xs text-muted-foreground">
          {scoreLabel(interview.overallScore)}
        </p>
      </div>

      <div className="flex items-center gap-1">
        <Link href={`/interviews/${interview.id}`}>
          <Button size="sm" variant="outline">
            {interview.status === "DRAFT"
              ? "Open"
              : interview.status === "IN_PROGRESS"
                ? "Resume"
                : "View report"}
          </Button>
        </Link>
        {pendingDelete ? (
          <>
            <Button
              disabled={busy}
              onClick={onDelete}
              size="sm"
              variant="destructive"
            >
              {busy ? "Deleting…" : "Confirm"}
            </Button>
            <Button onClick={onCancelDelete} size="sm" variant="ghost">
              Cancel
            </Button>
          </>
        ) : (
          <Button
            className="text-destructive"
            onClick={onDelete}
            size="sm"
            variant="ghost"
          >
            Delete
          </Button>
        )}
      </div>
    </li>
  );
}

function EmptyState() {
  return (
    <div className="px-6 py-12 text-center">
      <h3 className="font-semibold text-foreground">No interviews yet</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        Set a target role, pick a difficulty and generate a tailored interview.
        Everything runs with the built-in interviewer, no API key required.
      </p>
      <Link className="mt-5 inline-block" href="/interviews/new">
        <Button>Start your first interview</Button>
      </Link>
    </div>
  );
}
