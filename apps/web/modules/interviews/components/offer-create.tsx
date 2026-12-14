"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";

export function OfferCreateForm({
  applicationId,
}: {
  applicationId: string;
}) {
  const [position, setPosition] = useState("");
  const [compensation, setCompensation] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [startDate, setStartDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");

  const create = trpc.interview.scheduling.createOffer.useMutation();
  const pending = create.isPending;
  const error = create.error?.message ?? "";
  const now = new Date().toISOString().slice(0, 16);

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Create offer
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Send a formal offer to the candidate.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Position
          </label>
          <input
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            placeholder="Senior Platform Engineer"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground block">
              Compensation
            </label>
            <input
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              type="number"
              value={compensation}
              onChange={(event) => setCompensation(event.target.value)}
              placeholder="95000"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground block">
              Currency
            </label>
            <input
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              maxLength={3}
              onChange={(event) =>
                setCurrency(event.target.value.toUpperCase())
              }
              value={currency}
              placeholder="USD"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground block">
              Start date
            </label>
            <input
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              type="datetime-local"
              min={now}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground block">
              Expiry date
            </label>
            <input
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              type="datetime-local"
              min={now}
              value={expiryDate}
              onChange={(event) => setExpiryDate(event.target.value)}
            />
          </div>
        </div>

        {error ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          disabled={pending || !position || !compensation || !startDate || !expiryDate}
          onClick={() =>
            create.mutate({
              applicationId,
              position,
              compensation: Number(compensation),
              currency,
              startDate,
              expiryDate,
            })
          }
        >
          {pending ? "Creating…" : "Create offer"}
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
