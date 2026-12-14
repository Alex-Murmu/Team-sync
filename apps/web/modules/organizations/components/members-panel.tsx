"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
  OrganizationMemberRecord,
  OrganizationRole,
} from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import { useSession } from "@/lib/auth/use-session";
import {
  ORGANIZATION_ROLES,
  ROLE_LABEL,
  ROLE_VARIANT,
  canAssignRole,
  canManageMember,
  initials,
} from "../lib/organization";

const NO_DEPARTMENT = "none";

export function MembersPanel({
  organizationId,
  viewerRole,
  canManage,
  members,
  departments,
}: {
  organizationId: string;
  viewerRole: OrganizationRole;
  canManage: boolean;
  members: JsonSerialized<OrganizationMemberRecord>[];
  departments: JsonSerialized<DepartmentSummary>[];
}) {
  const utils = trpc.useUtils();
  const { user } = useSession();
  const [removeTarget, setRemoveTarget] =
    useState<JsonSerialized<OrganizationMemberRecord> | null>(null);

  const refresh = () => {
    utils.organization.get.invalidate({ organizationId });
    utils.organization.list.invalidate();
  };

  const update = trpc.organization.members.update.useMutation({
    onSuccess: refresh,
  });
  const remove = trpc.organization.members.remove.useMutation({
    onSuccess() {
      setRemoveTarget(null);
      refresh();
    },
  });

  function changeRole(
    member: JsonSerialized<OrganizationMemberRecord>,
    role: OrganizationRole
  ) {
    if (role === member.role) return;
    update.mutate({ organizationId, memberId: member.id, role });
  }

  function changeDepartment(
    member: JsonSerialized<OrganizationMemberRecord>,
    value: string
  ) {
    const departmentId = value === NO_DEPARTMENT ? null : value;
    if (departmentId === member.departmentId) return;
    update.mutate({ organizationId, memberId: member.id, departmentId });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Members</h2>
          <p className="text-sm text-muted-foreground">
            {members.length} {members.length === 1 ? "person" : "people"} in this
            workspace.
          </p>
        </div>
      </div>

      {update.error ? (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {update.error.message}
        </p>
      ) : null}

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Person</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="hidden md:table-cell">Department</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => {
              const isSelf = member.userId === user?.id;
              const manageable =
                canManage && canManageMember(viewerRole, member.role);
              const pending = update.variables?.memberId === member.id;

              return (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                        {initials(member.user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {member.user.name}
                          {isSelf ? (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              you
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {member.user.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    {manageable ? (
                      <Select
                        onValueChange={(value) =>
                          changeRole(member, value as OrganizationRole)
                        }
                        value={member.role}
                      >
                        <SelectTrigger
                          aria-label={`Role for ${member.user.name}`}
                          className="w-36"
                          disabled={pending}
                          size="sm"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ORGANIZATION_ROLES.filter(
                            (role) =>
                              role === member.role ||
                              canAssignRole(viewerRole, role)
                          ).map((role) => (
                            <SelectItem key={role} value={role}>
                              {ROLE_LABEL[role]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant={ROLE_VARIANT[member.role]}>
                        {ROLE_LABEL[member.role]}
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="hidden md:table-cell">
                    {manageable && departments.length > 0 ? (
                      <Select
                        onValueChange={(value) =>
                          changeDepartment(member, value)
                        }
                        value={member.departmentId ?? NO_DEPARTMENT}
                      >
                        <SelectTrigger
                          aria-label={`Department for ${member.user.name}`}
                          className="w-40"
                          disabled={pending}
                          size="sm"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_DEPARTMENT}>
                            No department
                          </SelectItem>
                          {departments.map((department) => (
                            <SelectItem key={department.id} value={department.id}>
                              {department.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {member.department?.name ?? "No department"}
                      </span>
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    {manageable && !isSelf ? (
                      <Button
                        onClick={() => setRemoveTarget(member)}
                        size="sm"
                        variant="ghost"
                      >
                        Remove
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        open={Boolean(removeTarget)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove member</DialogTitle>
            <DialogDescription>
              {removeTarget
                ? `${removeTarget.user.name} will lose access to this workspace. Their interviews and candidates stay with the workspace.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {remove.error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {remove.error.message}
            </p>
          ) : null}

          <DialogFooter>
            <Button
              onClick={() => setRemoveTarget(null)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={remove.isPending}
              onClick={() => {
                if (!removeTarget) return;
                remove.mutate({ organizationId, memberId: removeTarget.id });
              }}
              variant="destructive"
            >
              {remove.isPending ? "Removing…" : "Remove member"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
