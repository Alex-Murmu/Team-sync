"use client";

import { useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@team-sync/ui";

import type {
  DepartmentSummary,
  JsonSerialized,
  OrganizationRole,
  PendingInvitation,
} from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import {
  ORGANIZATION_ROLES,
  ROLE_LABEL,
  canAssignRole,
  formatDateTime,
  inviteLink,
} from "../lib/organization";
import { Field } from "./field";

const NO_DEPARTMENT = "none";

const STATUS_VARIANT: Record<
  PendingInvitation["status"],
  "default" | "secondary" | "outline" | "warning" | "success" | "destructive"
> = {
  PENDING: "warning",
  ACCEPTED: "success",
  REVOKED: "destructive",
  EXPIRED: "outline",
};

export function InvitationsPanel({
  organizationId,
  viewerRole,
  invitations,
  departments,
}: {
  organizationId: string;
  viewerRole: OrganizationRole;
  invitations: JsonSerialized<PendingInvitation>[];
  departments: JsonSerialized<DepartmentSummary>[];
}) {
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrganizationRole>("INTERVIEWER");
  const [departmentId, setDepartmentId] = useState<string>(NO_DEPARTMENT);
  const [lastInvite, setLastInvite] =
    useState<JsonSerialized<PendingInvitation> | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const refresh = () => {
    utils.organization.get.invalidate({ organizationId });
    utils.organization.invitations.list.invalidate({ organizationId });
    utils.organization.list.invalidate();
  };

  const create = trpc.organization.invitations.create.useMutation({
    onSuccess(data) {
      setLastInvite(data.invitation);
      setEmail("");
      refresh();
    },
  });

  const revoke = trpc.organization.invitations.revoke.useMutation({
    onSuccess: refresh,
  });

  const invitableRoles = ORGANIZATION_ROLES.filter(
    (candidate) =>
      candidate === role || canAssignRole(viewerRole, candidate)
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate({
      organizationId,
      email: email.trim(),
      role,
      departmentId: departmentId === NO_DEPARTMENT ? null : departmentId,
    });
  }

  async function copyLink(invitation: JsonSerialized<PendingInvitation>) {
    try {
      await navigator.clipboard.writeText(inviteLink(invitation.token));
      setCopiedId(invitation.id);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Invitations</h2>
        <p className="text-sm text-muted-foreground">
          Invite teammates by email. Sending happens locally, so you can copy
          the secure link and share it yourself.
        </p>
      </div>

      <form
        className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-[1fr_auto_auto_auto] md:items-end"
        onSubmit={handleSubmit}
      >
        <Field htmlFor="invitation-email" label="Email">
          <Input
            id="invitation-email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="teammate@company.com"
            required
            type="email"
            value={email}
          />
        </Field>

        <Field label="Role">
          <Select
            onValueChange={(value) => setRole(value as OrganizationRole)}
            value={role}
          >
            <SelectTrigger aria-label="Invitation role" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {invitableRoles.map((candidate) => (
                <SelectItem key={candidate} value={candidate}>
                  {ROLE_LABEL[candidate]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Department">
          <Select onValueChange={setDepartmentId} value={departmentId}>
            <SelectTrigger aria-label="Invitation department" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_DEPARTMENT}>No department</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Button disabled={create.isPending || email.trim().length === 0}>
          {create.isPending ? "Inviting…" : "Create invite"}
        </Button>

        {create.error ? (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive md:col-span-4"
            role="alert"
          >
            {create.error.message}
          </p>
        ) : null}
      </form>

      {lastInvite ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
          <span className="text-foreground">
            Invite for <strong>{lastInvite.email}</strong> is ready.
          </span>
          <code className="max-w-full truncate rounded bg-background px-2 py-1 text-xs text-muted-foreground">
            {inviteLink(lastInvite.token)}
          </code>
          <Button
            onClick={() => void copyLink(lastInvite)}
            size="sm"
            variant="outline"
          >
            {copiedId === lastInvite.id ? "Copied" : "Copy link"}
          </Button>
        </div>
      ) : null}

      {revoke.error ? (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {revoke.error.message}
        </p>
      ) : null}

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Expires</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.length === 0 ? (
              <TableRow>
                <TableCell
                  className="py-8 text-center text-sm text-muted-foreground"
                  colSpan={6}
                >
                  No pending invitations. Create one above.
                </TableCell>
              </TableRow>
            ) : (
              invitations.map((invitation) => {
                const pending = invitation.status === "PENDING";
                return (
                  <TableRow key={invitation.id}>
                    <TableCell className="text-foreground">
                      {invitation.email}
                    </TableCell>
                    <TableCell>{ROLE_LABEL[invitation.role]}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {invitation.department?.name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[invitation.status]}>
                        {invitation.status.toLowerCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDateTime(invitation.expiresAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {pending ? (
                          <Button
                            onClick={() => void copyLink(invitation)}
                            size="xs"
                            variant="outline"
                          >
                            {copiedId === invitation.id ? "Copied" : "Copy link"}
                          </Button>
                        ) : null}
                        {pending ? (
                          <Button
                            disabled={
                              revoke.isPending &&
                              revoke.variables?.invitationId === invitation.id
                            }
                            onClick={() =>
                              revoke.mutate({
                                organizationId,
                                invitationId: invitation.id,
                              })
                            }
                            size="xs"
                            variant="ghost"
                          >
                            Revoke
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
