"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@team-sync/ui";

import type {
  ApplicationRecord,
  DecisionOutcome,
  JsonSerialized,
} from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import { formatJobDate } from "@/modules/jobs/lib/job";

const DECISIONS = [
  { value: "HIRE", label: "Hire", variant: "default" },
  { value: "REJECT", label: "Reject", variant: "destructive" },
  { value: "HOLD", label: "Hold", variant: "outline" },
] as const;

export function HiringDecision({
  application,
}: {
  application: JsonSerialized<ApplicationRecord>;
}) {
  const [decision, setDecision] = useState<DecisionOutcome>("HIRE");
  const [rationale, setRationale] = useState("");

  const make = trpc.interview.scheduling.makeDecision.useMutation({
    onSuccess() {},
  });

  const pending = make.isPending;
  const error = make.error?.message ?? "";

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Hiring decision
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Decide the outcome for this application and record your rationale.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-muted p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">
              {application.candidate?.name ?? "Candidate"}
            </p>
            <p className="text-sm text-muted-foreground">
              {application.candidate?.email}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">
              {application.job?.title}
            </p>
            <p className="text-xs text-muted-foreground">
              {application.job?.organization?.name}
            </p>
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Applied {formatJobDate(application.createdAt)}
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Decision
          </label>
          <div className="flex gap-2">
            {DECISIONS.map((item) => (
              <Button
                key={item.value}
                size="sm"
                variant={decision === item.value ? item.variant : "outline"}
                onClick={() =>
                  setDecision(item.value as "HIRE" | "REJECT" | "HOLD")
                }
              >
                {item.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Rationale
          </label>
          <textarea
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            maxLength={5000}
            onChange={(event) => setRationale(event.target.value)}
            placeholder="Why this decision…"
            rows={4}
            value={rationale}
          />
        </div>

        {error ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          disabled={pending}
          onClick={() =>
            make.mutate({ applicationId: application.id, decision, rationale })
          }
        >
          {pending ? "Recording…" : "Record decision"}
        </Button>
      </div>

      <Link
        className="mt-4 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline"
        href={`/applications`}
      >
        ← Back to applications
      </Link>
    </div>
  );
}
