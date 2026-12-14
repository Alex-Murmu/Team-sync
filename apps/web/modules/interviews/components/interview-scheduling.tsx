"use client";

import Link from "next/link";
import { useState } from "react";
import type { JsonSerialized, ManagedJob } from "@team-sync/types";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import {
  formatJobDate,
  isManagerRole,
} from "@/modules/jobs/lib/job";

export function InterviewScheduling({
  job,
}: {
  job: JsonSerialized<ManagedJob>;
}) {
  const organizations = trpc.organization.list.useQuery();
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const managerOrganizations = (
    organizations.data?.organizations ?? []
  ).filter((organization) => isManagerRole(organization.role));

  const activeOrganization =
    managerOrganizations.find(
      (organization) => organization.id === job.organizationId
    ) ?? managerOrganizations[0];

  if (!activeOrganization) return null;

  const slots = trpc.interview.scheduling.listSlots.useQuery({
    jobId: job.id,
  });
  const create = trpc.interview.scheduling.createSlot.useMutation({
    onSuccess() {
      slots.refetch();
      setTitle("");
      setStartTime("");
      setEndTime("");
    },
  });

  const pending = create.isPending;
  const now = new Date().toISOString().slice(0, 16);

  return (
    <div className="space-y-6">
      {create.error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {create.error.message}
        </p>
      ) : null}
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Interview scheduling
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Create time slots for {job.title} so candidates can book interviews.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Title
          </label>
          <input
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Technical screening"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Starts at
          </label>
          <input
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            type="datetime-local"
            min={now}
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground block">
            Ends at
          </label>
          <input
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            type="datetime-local"
            min={now}
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Button
            disabled={pending || !title || !startTime || !endTime}
            onClick={() =>
              create.mutate({
                jobId: job.id,
                title,
                startTime,
                endTime,
              })
            }
          >
            {pending ? "Creating…" : "Create slot"}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-semibold text-foreground">Time slots</h2>
          <span className="text-sm text-muted-foreground">
            {slots.data?.slots.length ?? 0} time slots
          </span>
        </div>
        {slots.isLoading ? (
          <div className="p-6">
            <div className="h-16 animate-pulse rounded-lg bg-muted" />
            <div className="h-16 animate-pulse rounded-lg bg-muted" />
          </div>
        ) : slots.error ? (
          <p className="px-6 py-8 text-sm text-destructive" role="alert">
            {slots.error.message}
          </p>
        ) : slots.data?.slots.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">
              No time slots yet. Create your first slot above.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {slots.data?.slots.map((slot) => (
              <li key={slot.id} className="px-6 py-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground truncate">
                      {slot.title}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatJobDate(slot.startTime)} to{" "}
                      {formatJobDate(slot.endTime)} · {slot.timeZone}
                    </p>
                    <Badge variant={slot.status === "AVAILABLE" ? "success" : "secondary"}>
                      {slot.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {slot._count.bookings}/{slot.maxCandidates} booked
                    </span>
                  </div>
                  <Link
                    className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                    href={`/interviews/book?slot=${slot.id}`}
                  >
                    Book slot
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Badge({
  children,
  variant = "secondary",
}: {
  children: React.ReactNode;
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "destructive";
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        variant === "success"
          ? "border-green/20 bg-green/10 text-green-700"
          : variant === "outline"
          ? "border-input text-muted-foreground"
          : "border-transparent bg-muted text-muted-foreground"
      }`}
    >
      {children}
    </span>
  );
}
