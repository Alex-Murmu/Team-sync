"use client";

import { useState } from "react";
import type { InterviewSlotRecord, JsonSerialized } from "@team-sync/types";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { formatJobDate } from "@/modules/jobs/lib/job";

export function InterviewBooking({
  slot,
}: {
  slot: JsonSerialized<InterviewSlotRecord>;
}) {
  const [booked, setBooked] = useState(false);
  const book = trpc.interview.scheduling.bookSlot.useMutation({
    onSuccess() {
      setBooked(true);
    },
  });

  if (booked) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <h2 className="font-semibold text-foreground">Booked!</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your interview has been booked. You will find it under My interviews.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Book interview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {slot.title} · {formatJobDate(slot.startTime)} to{" "}
          {formatJobDate(slot.endTime)} · {slot.timeZone}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {slot._count.bookings}/{slot.maxCandidates} booked
        </p>
      </div>
      {book.isPending ? (
        <p className="mt-4 text-sm text-muted-foreground">Booking…</p>
      ) : (
        <Button
          disabled={book.isPending}
          onClick={() => book.mutate({ slotId: slot.id })}
        >
          {book.isPending ? "Booking…" : "Book this slot"}
        </Button>
      )}
      {book.error ? (
        <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {book.error.message}
        </p>
      ) : null}
    </div>
  );
}
