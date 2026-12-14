"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { InterviewBooking } from "./interview-booking";

export default function BookInterviewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get("job");
  const slotId = searchParams.get("slot");

  const slots = trpc.interview.scheduling.listSlots.useQuery({
    jobId: jobId || "",
  });

  const availableSlot =
    slotId && slots.data?.slots
      ? slots.data.slots.find((s) => s.id === slotId)
      : null;

  if (!jobId) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <h2 className="font-semibold text-foreground">
          Book an interview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Please select a role first.
        </p>
        <Link className="mt-4 inline-block" href="/jobs">
          <Button variant="outline">Browse jobs</Button>
        </Link>
      </div>
    );
  }

  if (slots.isLoading) {
    return (
      <div className="p-6">
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (slots.error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {slots.error.message}
      </div>
    );
  }

  const available = (slots.data?.slots ?? []).filter(
    (s) => s.status === "AVAILABLE" && s._count.bookings < s.maxCandidates
  );

  if (availableSlot) {
    return <InterviewBooking slot={availableSlot} />;
  }

  if (available.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <h2 className="font-semibold text-foreground">
          No available slots
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          There are no open interview slots for this role right now.
        </p>
        <Link className="mt-4 inline-block" href="/jobs">
          <Button variant="outline">Browse jobs</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-foreground">
        Choose a time slot
      </h2>
      <ul className="divide-y divide-border">
        {available.map((s) => (
          <li key={s.id} className="px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">{s.title}</p>
              <p className="text-sm text-muted-foreground">
                {new Date(s.startTime).toLocaleString()} · {s.timeZone}
              </p>
            </div>
            <Button
              onClick={() =>
                router.push(`/interviews/book?slot=${s.id}&job=${jobId}`)
              }
            >
              Book
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
