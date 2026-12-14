"use client";

import { useState } from "react";
import type { InterviewSessionDetail, JsonSerialized } from "@team-sync/types";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { DIFFICULTY_LABEL } from "../lib/interview";
import {
  BackLink,
  CategoryBadge,
  DeleteInterviewButton,
  InterviewMeta,
  InterviewStatusBadge,
} from "./interview-shared";

export function InterviewDraftView({
  interview,
}: {
  interview: JsonSerialized<InterviewSessionDetail>;
}) {
  const utils = trpc.useUtils();
  const [error, setError] = useState<string | null>(null);

  const start = trpc.interview.start.useMutation({
    onSuccess() {
      utils.interview.get.invalidate({ id: interview.id });
      utils.interview.list.invalidate();
    },
    onError(mutationError) {
      setError(mutationError.message);
    },
  });

  const regenerate = trpc.interview.regenerate.useMutation({
    onSuccess() {
      utils.interview.get.invalidate({ id: interview.id });
    },
    onError(mutationError) {
      setError(mutationError.message);
    },
  });

  return (
    <div className="space-y-8">
      <div>
        <BackLink />
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                {interview.targetRole}
              </h1>
              <InterviewStatusBadge interview={interview} />
              <Badge variant="outline">
                {DIFFICULTY_LABEL[interview.difficulty]}
              </Badge>
            </div>
            <div className="mt-2">
              <InterviewMeta interview={interview} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={start.isPending}
              onClick={() => start.mutate({ id: interview.id })}
            >
              {start.isPending ? "Starting…" : "Start interview"}
            </Button>
            <Button
              disabled={regenerate.isPending || start.isPending}
              onClick={() => regenerate.mutate({ id: interview.id })}
              variant="outline"
            >
              {regenerate.isPending ? "Regenerating…" : "Regenerate questions"}
            </Button>
            <DeleteInterviewButton id={interview.id} />
          </div>
        </div>
      </div>

      {error ? (
        <p
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <div>
              <h2 className="font-semibold text-foreground">
                Generated questions
              </h2>
              <p className="text-sm text-muted-foreground">
                Review the plan before the timer starts.
              </p>
            </div>
            <span className="text-sm text-muted-foreground">
              {interview.questions.length} question
              {interview.questions.length === 1 ? "" : "s"}
            </span>
          </div>

          {interview.questions.length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">
              No questions were generated. Regenerate to try again.
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {interview.questions.map((question, index) => (
                <li className="flex gap-4 px-6 py-4" key={question.id}>
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums text-foreground">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {question.prompt}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <CategoryBadge category={question.category} />
                      {question.isFollowUp ? (
                        <Badge variant="warning">Follow-up</Badge>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">Focus areas</h2>
            {interview.techStack.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                No technologies selected. Questions will lean on the role and your
                resume.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {interview.techStack.map((tech) => (
                  <Badge key={tech} variant="secondary">
                    {tech}
                  </Badge>
                ))}
              </div>
            )}

            {interview.context ? (
              <div className="mt-4 border-t border-border pt-4">
                <h3 className="text-sm font-medium text-foreground">
                  Extra context
                </h3>
                <p className="mt-1 line-clamp-6 text-sm text-muted-foreground">
                  {interview.context}
                </p>
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">How it works</h2>
            <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
              <Bullet>Answers save as you go, so you can resume later.</Bullet>
              <Bullet>
                Thin answers trigger a follow-up question, up to three per
                interview.
              </Bullet>
              <Bullet>
                Finishing queues an evaluation and produces a scorecard.
              </Bullet>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span
        aria-hidden
        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-highlight"
      />
      {children}
    </li>
  );
}
