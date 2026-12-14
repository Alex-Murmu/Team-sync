"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { InterviewSessionDetail, JsonSerialized } from "@team-sync/types";
import { Badge, Button, Progress, Textarea } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import {
  formatClock,
  toDate,
} from "../lib/interview";
import {
  BackLink,
  CategoryBadge,
  InterviewStatusBadge,
} from "./interview-shared";

export function InterviewRoomView({
  interview,
}: {
  interview: JsonSerialized<InterviewSessionDetail>;
}) {
  const utils = trpc.useUtils();
  const questions = interview.questions;

  const firstUnanswered = questions.findIndex(
    (question) => question.answeredAt === null
  );
  const fallbackIndex =
    firstUnanswered === -1 ? questions.length - 1 : firstUnanswered;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeIndex = (() => {
    if (!activeId) return fallbackIndex;
    const index = questions.findIndex((question) => question.id === activeId);
    return index === -1 ? fallbackIndex : index;
  })();

  const question = questions[activeIndex];
  const answered = questions.filter(
    (entry) => entry.answeredAt !== null
  ).length;
  const progress =
    questions.length === 0
      ? 0
      : Math.round((answered / questions.length) * 100);

  const startedAt = toDate(interview.startedAt)?.getTime() ?? null;
  const deadline =
    startedAt === null
      ? null
      : startedAt + interview.durationMinutes * 60_000;

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [deadline]);

  const remaining =
    deadline === null
      ? interview.durationMinutes * 60
      : Math.max(0, Math.ceil((deadline - now) / 1000));
  const timeUp = deadline !== null && remaining === 0;

  const save = trpc.interview.answer.useMutation({
    onSuccess(data) {
      utils.interview.get.invalidate({ id: interview.id });
      utils.interview.list.invalidate();

      if (data.followUp) {
        setActiveId(data.followUp.id);
        return;
      }

      // Advance to the next unanswered question after the one just saved.
      const next = questions.find(
        (entry) =>
          entry.position > (question?.position ?? 0) &&
          entry.answeredAt === null
      );
      if (next) setActiveId(next.id);
    },
    onError(mutationError) {
      setError(mutationError.message);
    },
  });

  const complete = trpc.interview.complete.useMutation({
    onSuccess() {
      utils.interview.get.invalidate({ id: interview.id });
      utils.interview.list.invalidate();
      utils.interview.stats.invalidate();
    },
    onError(mutationError) {
      setError(mutationError.message);
    },
  });

  if (!question) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          This interview has no questions. Go back and regenerate it.
        </p>
      </div>
    );
  }

  const sourceQuestion = question.isFollowUp
    ? questions.find((entry) => entry.id === question.sourceQuestionId)
    : null;

  const allAnswered = questions.every((entry) => entry.answeredAt !== null);

  return (
    <div className="space-y-6">
      <div>
        <BackLink />
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {interview.targetRole}
              </h1>
              <InterviewStatusBadge interview={interview} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Answer in your own words. Progress is saved as you go.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full border px-3 py-1 text-sm font-medium tabular-nums ${
                timeUp
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-border bg-card text-foreground"
              }`}
            >
              {timeUp ? "Time is up" : formatClock(remaining)}
            </span>
            <Button
              disabled={answered === 0 || complete.isPending}
              onClick={() => complete.mutate({ id: interview.id })}
            >
              {complete.isPending ? "Finishing…" : "Finish interview"}
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {answered} of {questions.length} answered
            </span>
            <span>{progress}%</span>
          </div>
          <Progress className="mt-1.5" value={progress} />
        </div>
      </div>

      {timeUp && !allAnswered ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          The timer has run out, but you can still finish your current answer
          and submit.
        </p>
      ) : null}

      {allAnswered ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-accent px-5 py-4">
          <p className="text-sm font-medium text-accent-foreground">
            Every question is answered. Finish to generate your scorecard.
          </p>
          <Button
            disabled={complete.isPending}
            onClick={() => complete.mutate({ id: interview.id })}
            size="sm"
          >
            {complete.isPending ? "Finishing…" : "Finish interview"}
          </Button>
        </div>
      ) : null}

      {error ? (
        <p
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-border bg-card p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Questions
          </p>
          <ol className="space-y-1">
            {questions.map((entry, index) => {
              const isActive = index === activeIndex;
              return (
                <li key={entry.id}>
                  <button
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                    onClick={() => setActiveId(entry.id)}
                    type="button"
                  >
                    <span
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : entry.answeredAt
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                            : "bg-muted text-foreground"
                      }`}
                    >
                      {entry.answeredAt ? "✓" : index + 1}
                    </span>
                    <span className="truncate">
                      {entry.isFollowUp ? "Follow-up" : `Question ${index + 1}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        <section className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Question {activeIndex + 1} of {questions.length}
            </span>
            <CategoryBadge category={question.category} />
            {question.isFollowUp ? (
              <Badge variant="warning">Follow-up</Badge>
            ) : null}
          </div>

          {sourceQuestion ? (
            <p className="mt-3 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Follow-up to:</span>{" "}
              {sourceQuestion.prompt}
            </p>
          ) : null}

          <h2 className="mt-4 text-xl font-medium leading-relaxed text-foreground">
            {question.prompt}
          </h2>

          <AnswerComposer
            defaultValue={question.answer ?? ""}
            key={question.id}
            onSubmit={(value) => {
              setError(null);
              save.mutate({
                id: interview.id,
                questionId: question.id,
                answer: value,
              });
            }}
            pending={save.isPending}
            saved={question.answeredAt !== null}
          />

          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <Button
              disabled={activeIndex === 0}
              onClick={() => setActiveId(questions[activeIndex - 1]?.id ?? null)}
              size="sm"
              variant="ghost"
            >
              ← Previous
            </Button>
            <Button
              disabled={activeIndex >= questions.length - 1}
              onClick={() => setActiveId(questions[activeIndex + 1]?.id ?? null)}
              size="sm"
              variant="ghost"
            >
              Next →
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function AnswerComposer({
  defaultValue,
  saved,
  pending,
  onSubmit,
}: {
  defaultValue: string;
  saved: boolean;
  pending: boolean;
  onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  }

  return (
    <form className="mt-6" onSubmit={submit}>
      <label
        className="text-sm font-medium text-foreground"
        htmlFor="interview-answer"
      >
        Your answer
      </label>
      <Textarea
        className="mt-2"
        disabled={pending}
        id="interview-answer"
        maxLength={10_000}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Walk through your reasoning, trade-offs and the result…"
        rows={8}
        value={value}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {value.trim().length} / 10,000 characters
          {saved ? " · saved" : ""}
        </span>
        <Button
          disabled={pending || value.trim().length === 0}
          size="sm"
          type="submit"
        >
          {pending
            ? "Saving…"
            : saved
              ? "Update answer"
              : "Save answer"}
        </Button>
      </div>
    </form>
  );
}
