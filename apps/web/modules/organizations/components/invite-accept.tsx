"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { useSession } from "@/lib/auth/use-session";
import {
  ROLE_LABEL,
  formatDateTime,
  initials,
} from "../lib/organization";

export function InviteAcceptView({ token }: { token: string }) {
  const router = useRouter();
  const utils = trpc.useUtils();
  const { user } = useSession();
  const invitation = trpc.organization.invitations.get.useQuery({ token });

  const accept = trpc.organization.invitations.accept.useMutation({
    onSuccess() {
      utils.organization.list.invalidate();
      utils.organization.get.invalidate();
      router.push("/settings/organization");
      router.refresh();
    },
  });

  if (invitation.isLoading) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (invitation.error || !invitation.data) {
    const code = invitation.error?.data?.appCode;
    const message =
      code === "INVITATION_EXPIRED"
        ? "This invitation has expired. Ask a workspace admin for a fresh link."
        : invitation.error?.message ?? "This invitation is not valid.";

    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-xl border border-destructive/30 bg-destructive/10 p-6">
        <h1 className="text-lg font-semibold text-foreground">
          Invitation unavailable
        </h1>
        <p className="text-sm text-destructive">{message}</p>
        <Link className="text-sm text-primary underline-offset-4 hover:underline" href="/dashboard">
          Go to dashboard
        </Link>
      </div>
    );
  }

  const { invitation: invite, emailMatches } = invitation.data;
  const organization = invite.organization;

  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          {organization.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt=""
              className="size-12 rounded-lg border border-border object-cover"
              src={organization.logoUrl}
            />
          ) : (
            <span className="flex size-12 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              {initials(organization.name)}
            </span>
          )}
          <div>
            <p className="text-sm text-muted-foreground">You are invited to</p>
            <h1 className="text-xl font-semibold text-foreground">
              {organization.name}
            </h1>
          </div>
        </div>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Role</dt>
            <dd>
              <Badge variant="secondary">{ROLE_LABEL[invite.role]}</Badge>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Department</dt>
            <dd className="text-foreground">
              {invite.department?.name ?? "No department"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Invited by</dt>
            <dd className="text-foreground">
              {invite.invitedBy?.name ?? "A workspace admin"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Expires</dt>
            <dd className="text-foreground">{formatDateTime(invite.expiresAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Sent to</dt>
            <dd className="text-foreground">{invite.email}</dd>
          </div>
        </dl>

        {!emailMatches ? (
          <p className="mt-4 rounded-lg border border-border bg-accent px-4 py-3 text-sm text-accent-foreground">
            You are signed in as {user?.email ?? "another account"}. Sign in with{" "}
            {invite.email} to accept this invitation.
          </p>
        ) : null}

        {accept.error ? (
          <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {accept.error.message}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            disabled={!emailMatches || accept.isPending}
            onClick={() => accept.mutate({ token })}
          >
            {accept.isPending ? "Joining…" : "Accept invitation"}
          </Button>
          <Link href="/settings/organization">
            <Button variant="outline">View workspace</Button>
          </Link>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Joining switches your active workspace to {organization.name}.
      </p>
    </div>
  );
}
