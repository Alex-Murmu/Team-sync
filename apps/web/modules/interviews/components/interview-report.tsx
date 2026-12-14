"use client";

import Link from "next/link";
import type { InterviewSessionDetail, JsonSerialized } from "@team-sync/types";
import { Badge, Button } from "@team-sync/ui";

import {
  categoryScores,
  formatDateTime,
  scoreLabel,
} from "../lib/interview";
import {
  BackLink,
  CategoryBadge,
  DeleteInterviewButton,
  InterviewStatusBadge,
  ScoreBar,
} from "./interview-shared";

export function InterviewReportView({
  interview,
}: {
  interview: JsonSerialized<InterviewSessionDetail>;
}) {
  const categories = categoryScores(interview.questions);
  const answered = interview.questions.filter(
    (question) => question.answeredAt !== null
  ).length;
  const overall = interview.overallScore;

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
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {answered} of {interview.questions.length} questions answered ·
              Evaluated {formatDateTime(interview.evaluatedAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/interviews/new">
              <Button variant="outline">Practise again</Button>
            </Link>
            <DeleteInterviewButton id={interview.id} />
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="grid gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
          <div className="flex flex-col items-start justify-center rounded-xl bg-muted px-6 py-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Overall score
            </p>
            <p className="mt-2 text-6xl font-semibold tabular-nums text-foreground">
              {overall ?? "—"}
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {scoreLabel(overall)}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Averaged across every answered question.
            </p>
          </div>

          <div>
            {interview.summary ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {interview.summary}
              </p>
            ) : null}

            {categories.length > 0 ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {categories.map((category) => (
                  <ScoreBar
                    hint={`${category.score}/100 · ${category.count} ${
                      category.count === 1 ? "question" : "questions"
                    }`}
                    key={category.category}
                    label={category.category}
                    value={category.score}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {interview.strengths.length > 0 || interview.improvements.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {interview.strengths.length > 0 ? (
            <section className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">What went well</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {interview.strengths.map((strength) => (
                  <li className="flex items-start gap-2" key={strength}>
                    <span
                      aria-hidden
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-highlight"
                    />
                    {strength}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {interview.improvements.length > 0 ? (
            <section className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">Where to improve</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {interview.improvements.map((improvement) => (
                  <li className="flex items-start gap-2" key={improvement}>
                    <span
                      aria-hidden
                      className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
                    />
                    {improvement}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}

      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-6 py-4">
          <h2 className="font-semibold text-foreground">Question breakdown</h2>
          <p className="text-sm text-muted-foreground">
            Technical accuracy, clarity and depth for every answer.
          </p>
        </div>

        <ol className="divide-y divide-border">
          {interview.questions.map((question, index) => (
            <li className="px-6 py-6" key={question.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums text-foreground">
                    {index + 1}
                  </span>
                  <CategoryBadge category={question.category} />
                  {question.isFollowUp ? (
                    <Badge variant="warning">Follow-up</Badge>
                  ) : null}
                  {question.answeredAt === null ? (
                    <Badge variant="outline">Not answered</Badge>
                  ) : null}
                </div>
                <span className="text-lg font-semibold tabular-nums text-foreground">
                  {question.score ?? "—"}
                  <span className="text-xs font-normal text-muted-foreground">
                    /100
                  </span>
                </span>
              </div>

              <p className="mt-3 font-medium text-foreground">
                {question.prompt}
              </p>

              {question.answer ? (
                <div className="mt-3 rounded-lg border border-border bg-muted/50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Your answer
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                    {question.answer}
                  </p>
                </div>
              ) : null}

              {question.feedback ? (
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {question.feedback}
                </p>
              ) : null}

              {question.score !== null ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <ScoreBar label="Technical" value={question.technical ?? 0} />
                  <ScoreBar label="Clarity" value={question.clarity ?? 0} />
                  <ScoreBar label="Depth" value={question.depth ?? 0} />
                </div>
              ) : null}

              {question.strengths.length > 0 ||
              question.improvements.length > 0 ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {question.strengths.length > 0 ? (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Strengths
                      </p>
                      <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
                        {question.strengths.map((strength) => (
                          <li key={strength}>+ {strength}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {question.improvements.length > 0 ? (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Improvements
                      </p>
                      <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
                        {question.improvements.map((improvement) => (
                          <li key={improvement}>→ {improvement}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
