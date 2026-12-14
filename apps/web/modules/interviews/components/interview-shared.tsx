"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button } from "@team-sync/ui";

import type { InterviewSessionDetail, JsonSerialized } from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import {
  DIFFICULTY_LABEL,
  STATUS_LABEL,
  STATUS_VARIANT,
  formatDate,
} from "../lib/interview";

export function BackLink() {
  return (
    <Link
      className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      href="/interviews"
    >
      ← All interviews
    </Link>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  return <Badge variant="secondary">{category}</Badge>;
}

export function InterviewStatusBadge({
  interview,
}: {
  interview: Pick<JsonSerialized<InterviewSessionDetail>, "status">;
}) {
  return (
    <Badge variant={STATUS_VARIANT[interview.status]}>
      {STATUS_LABEL[interview.status]}
    </Badge>
  );
}

export function InterviewMeta({
  interview,
}: {
  interview: JsonSerialized<InterviewSessionDetail>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Badge variant="outline">{DIFFICULTY_LABEL[interview.difficulty]}</Badge>
      <span>{interview.durationMinutes} min</span>
      <span aria-hidden>·</span>
      <span>
        {interview.questions.length} question
        {interview.questions.length === 1 ? "" : "s"}
      </span>
      <span aria-hidden>·</span>
      <span>Created {formatDate(interview.createdAt)}</span>
      {interview.resume ? (
        <>
          <span aria-hidden>·</span>
          <span className="truncate">{interview.resume.fileName}</span>
        </>
      ) : null}
    </div>
  );
}

export function DeleteInterviewButton({
  id,
  label = "Delete",
}: {
  id: string;
  label?: string;
}) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [confirming, setConfirming] = useState(false);

  const remove = trpc.interview.delete.useMutation({
    onSuccess() {
      utils.interview.list.invalidate();
      utils.interview.stats.invalidate();
      router.push("/interviews");
    },
  });

  if (!confirming) {
    return (
      <Button
        className="text-destructive"
        onClick={() => setConfirming(true)}
        size="sm"
        variant="ghost"
      >
        {label}
      </Button>
    );
  }

  return (
    <span className="flex items-center gap-1">
      <Button
        disabled={remove.isPending}
        onClick={() => remove.mutate({ id })}
        size="sm"
        variant="destructive"
      >
        {remove.isPending ? "Deleting…" : "Confirm delete"}
      </Button>
      <Button
        onClick={() => setConfirming(false)}
        size="sm"
        variant="ghost"
      >
        Cancel
      </Button>
      {remove.error ? (
        <span className="text-xs text-destructive">{remove.error.message}</span>
      ) : null}
    </span>
  );
}

export function ScoreBar({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <span className="text-sm tabular-nums text-muted-foreground">
          {hint ?? `${value}/100`}
        </span>
      </div>
      <div
        aria-hidden
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}
