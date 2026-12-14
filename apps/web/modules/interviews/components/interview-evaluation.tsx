"use client";

import { useState } from "react";
import type { InterviewSessionDetail, JsonSerialized } from "@team-sync/types";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import {
  BackLink,
  DeleteInterviewButton,
  InterviewMeta,
  InterviewStatusBadge,
} from "./interview-shared";

export function InterviewEvaluationView({
  interview,
}: {
  interview: JsonSerialized<InterviewSessionDetail>;
}) {
  const utils = trpc.useUtils();
  const [error, setError] = useState<string | null>(null);
  const failed = interview.status === "FAILED";

  const retry = trpc.interview.complete.useMutation({
    onSuccess() {
      utils.interview.get.invalidate({ id: interview.id });
      utils.interview.list.invalidate();
      utils.interview.stats.invalidate();
    },
    onError(mutationError) {
      setError(mutationError.message);
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <BackLink />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            {interview.targetRole}
          </h1>
          <InterviewStatusBadge interview={interview} />
        </div>
        <div className="mt-2">
          <InterviewMeta interview={interview} />
        </div>
      </div>

      {failed ? (
        <section className="rounded-xl border border-destructive/30 bg-card p-6">
          <h2 className="font-semibold text-foreground">
            The evaluation did not finish
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Your answers are saved. Retry the evaluation to generate the
            scorecard. If the problem keeps happening, you can start a new
            interview instead.
          </p>
          {interview.evaluationError ? (
            <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {interview.evaluationError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button
              disabled={retry.isPending}
              onClick={() => retry.mutate({ id: interview.id })}
            >
              {retry.isPending ? "Retrying…" : "Retry evaluation"}
            </Button>
            <DeleteInterviewButton id={interview.id} label="Delete interview" />
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-border bg-card p-10 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent">
            <span className="size-3 animate-pulse rounded-full bg-brand-highlight" />
          </div>
          <h2 className="mt-4 font-semibold text-foreground">
            Scoring your answers…
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            The interviewer is comparing each answer against the expected
            points, then building your scorecard. This page refreshes
            automatically.
          </p>

          <div className="mx-auto mt-8 max-w-md space-y-3">
            <div className="h-3 animate-pulse rounded-full bg-muted" />
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-muted" />
            <div className="h-3 w-3/5 animate-pulse rounded-full bg-muted" />
          </div>
        </section>
      )}

      {error ? (
        <p
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
