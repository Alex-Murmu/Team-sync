"use client";

import Link from "next/link";
import { Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { useSession } from "@/lib/auth/use-session";
import { formatJobDate } from "@/modules/jobs/lib/job";

const STATUS_LABEL: Record<string, string> = {
  SENT: "Sent",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  REVOKED: "Revoked",
};

export function OfferCard({
  offerId,
}: {
  offerId: string;
}) {
  const utils = trpc.useUtils();
  const { user } = useSession();
  const offer = trpc.interview.scheduling.getOffer.useQuery({ offerId });
  const acceptOffer = trpc.interview.scheduling.respondToOffer.useMutation({
    onSuccess() {
      utils.interview.scheduling.getOffer.invalidate();
    },
  });

  const pending = acceptOffer.isPending;

  if (offer.isLoading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (offer.error || !offer.data) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {offer.error?.message ?? "Offer not found"}
      </div>
    );
  }

  const data = offer.data.offer;
  const viewerIsCandidate = Boolean(
    user && data.candidateId === user.id
  );

  return (
    <div className="space-y-5 rounded-xl border border-border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Job offer</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.position} at{" "}
          {data.application.job.organization.name}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-muted p-4">
          <p className="text-xs text-muted-foreground">Compensation</p>
          <p className="mt-1 font-semibold text-foreground">
            {data.compensation.toLocaleString()} {data.currency}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-muted p-4">
          <p className="text-xs text-muted-foreground">Start date</p>
          <p className="mt-1 font-semibold text-foreground">
            {formatJobDate(data.startDate)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-muted p-4">
          <p className="text-xs text-muted-foreground">Expires</p>
          <p className="mt-1 font-semibold text-foreground">
            {formatJobDate(data.expiryDate)}
          </p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Status:
        <span className="ml-1 font-semibold">
          {STATUS_LABEL[data.status] ?? data.status}
        </span>
      </p>

      {data.offerLetterUrl ? (
        <Link
          className="mt-3 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline"
          href={data.offerLetterUrl}
          target="_blank"
          rel="noreferrer"
        >
          View offer letter
        </Link>
      ) : null}

      {viewerIsCandidate && data.status === "SENT" ? (
        <div className="mt-5 flex gap-3">
          <Button
            disabled={pending}
            variant="default"
            onClick={() =>
              acceptOffer.mutate({ offerId: data.id, accept: true })
            }
          >
            {pending ? "Accepting…" : "Accept offer"}
          </Button>
          <Button
            disabled={pending}
            variant="outline"
            onClick={() =>
              acceptOffer.mutate({ offerId: data.id, accept: false })
            }
          >
            Decline
          </Button>
        </div>
      ) : null}

      {acceptOffer.error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {acceptOffer.error.message}
        </p>
      ) : null}
    </div>
  );
}
