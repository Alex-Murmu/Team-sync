"use client";

import { useState } from "react";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";

const RECOMMENDATIONS = [
  { value: "HIRE", label: "Hire" },
  { value: "NO_HIRE", label: "No hire" },
  { value: "MAYBE", label: "Maybe" },
] as const;

export function InterviewFeedbackForm({
  sessionId,
}: {
  sessionId: string;
}) {
  const [rating, setRating] = useState(3);
  const [recommendation, setRecommendation] = useState<"HIRE" | "NO_HIRE" | "MAYBE">(
    "MAYBE"
  );
  const [strengths, setStrengths] = useState("");
  const [concerns, setConcerns] = useState("");
  const [feedbackText, setFeedbackText] = useState("");

  const submit = trpc.interview.scheduling.submitFeedback.useMutation();

  const pending = submit.isPending;
  const error = submit.error?.message ?? "";

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold text-foreground">
        Interview scorecard
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Rate the candidate and record your recommendation.
      </p>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Overall rating
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Button
                key={n}
                size="sm"
                variant={rating === n ? "default" : "outline"}
                onClick={() => setRating(n)}
              >
                {n}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Recommendation
          </label>
          <div className="flex gap-2">
            {RECOMMENDATIONS.map((item) => (
              <Button
                key={item.value}
                size="sm"
                variant={
                  recommendation === item.value ? "default" : "outline"
                }
                onClick={() =>
                  setRecommendation(item.value as "HIRE" | "NO_HIRE" | "MAYBE")
                }
              >
                {item.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Strengths
          </label>
          <textarea
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            maxLength={200}
            onChange={(event) => setStrengths(event.target.value)}
            placeholder="What stood out positively…"
            rows={2}
            value={strengths}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Concerns
          </label>
          <textarea
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            maxLength={200}
            onChange={(event) => setConcerns(event.target.value)}
            placeholder="Any concerns or gaps…"
            rows={2}
            value={concerns}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Feedback notes
          </label>
          <textarea
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            maxLength={5000}
            onChange={(event) => setFeedbackText(event.target.value)}
            placeholder="Detailed notes for the hiring team…"
            rows={4}
            value={feedbackText}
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
            submit.mutate({
              sessionId,
              overallRating: rating,
              hireRecommendation: recommendation,
              strengths: strengths ? [strengths] : [],
              concerns: concerns ? [concerns] : [],
              feedbackText,
            })
          }
        >
          {pending ? "Submitting…" : "Submit feedback"}
        </Button>
      </div>
    </div>
  );
}
