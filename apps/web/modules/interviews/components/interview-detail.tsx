"use client";

import Link from "next/link";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { InterviewDraftView } from "./interview-draft";
import { InterviewEvaluationView } from "./interview-evaluation";
import { InterviewReportView } from "./interview-report";
import { InterviewRoomView } from "./interview-room";

export function InterviewDetailView({ id }: { id: string }) {
  const get = trpc.interview.get.useQuery(
    { id },
    {
      refetchInterval: (query) =>
        query.state.data?.interview.status === "EVALUATING" ? 2500 : false,
    }
  );

  if (get.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
        <div className="h-9 w-64 animate-pulse rounded bg-muted" />
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (get.error) {
    return (
      <div className="space-y-4 rounded-xl border border-border bg-card p-8">
        <h1 className="text-xl font-semibold text-foreground">
          Interview unavailable
        </h1>
        <p className="text-sm text-muted-foreground" role="alert">
          {get.error.message}
        </p>
        <Link href="/interviews">
          <Button variant="outline">Back to interviews</Button>
        </Link>
      </div>
    );
  }

  if (!get.data) return null;

  const interview = get.data.interview;

  switch (interview.status) {
    case "DRAFT":
      return <InterviewDraftView interview={interview} />;
    case "IN_PROGRESS":
      return <InterviewRoomView interview={interview} />;
    case "EVALUATING":
    case "FAILED":
      return <InterviewEvaluationView interview={interview} />;
    case "EVALUATED":
      return <InterviewReportView interview={interview} />;
  }
}
