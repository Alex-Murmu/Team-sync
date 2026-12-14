"use client";

import { useState, type FormEvent } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
} from "@team-sync/ui";

import type { DepartmentSummary, JsonSerialized } from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import { formatDate } from "../lib/organization";
import { Field } from "./field";

export function DepartmentsPanel({
  organizationId,
  canManage,
  departments,
}: {
  organizationId: string;
  canManage: boolean;
  departments: JsonSerialized<DepartmentSummary>[];
}) {
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<JsonSerialized<DepartmentSummary> | null>(null);
  const [deleting, setDeleting] = useState<JsonSerialized<DepartmentSummary> | null>(null);

  const refresh = () => {
    utils.organization.get.invalidate({ organizationId });
    utils.organization.departments.list.invalidate({ organizationId });
    utils.organization.list.invalidate();
  };

  const create = trpc.organization.departments.create.useMutation({
    onSuccess() {
      setName("");
      setDescription("");
      refresh();
    },
  });

  const remove = trpc.organization.departments.remove.useMutation({
    onSuccess() {
      setDeleting(null);
      refresh();
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate({
      organizationId,
      name: name.trim(),
      description: description.trim(),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Departments</h2>
        <p className="text-sm text-muted-foreground">
          Group interviewers and future job openings by team, such as
          Engineering or Design.
        </p>
      </div>

      {canManage ? (
        <form
          className="grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-[1fr_2fr_auto] md:items-end"
          onSubmit={handleSubmit}
        >
          <Field htmlFor="department-name" label="Name">
            <Input
              id="department-name"
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              placeholder="Engineering"
              required
              value={name}
            />
          </Field>

          <Field htmlFor="department-description" label="Description">
            <Input
              id="department-description"
              maxLength={500}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this team owns"
              value={description}
            />
          </Field>

          <Button disabled={create.isPending || name.trim().length < 2}>
            {create.isPending ? "Adding…" : "Add department"}
          </Button>

          {create.error ? (
            <p
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive md:col-span-3"
              role="alert"
            >
              {create.error.message}
            </p>
          ) : null}
        </form>
      ) : null}

      {remove.error ? (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {remove.error.message}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {departments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground sm:col-span-2">
            No departments yet.
          </p>
        ) : (
          departments.map((department) => (
            <div
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
              key={department.id}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-foreground">
                    {department.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {department._count.members}{" "}
                    {department._count.members === 1 ? "member" : "members"} ·
                    created {formatDate(department.createdAt)}
                  </p>
                </div>
                {canManage ? (
                  <div className="flex gap-1">
                    <Button
                      onClick={() => setEditing(department)}
                      size="xs"
                      variant="outline"
                    >
                      Edit
                    </Button>
                    <Button
                      onClick={() => setDeleting(department)}
                      size="xs"
                      variant="ghost"
                    >
                      Delete
                    </Button>
                  </div>
                ) : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {department.description || "No description."}
              </p>
            </div>
          ))
        )}
      </div>

      {editing ? (
        <EditDepartmentDialog
          department={editing}
          key={editing.id}
          onClose={() => setEditing(null)}
          onSaved={refresh}
          organizationId={organizationId}
        />
      ) : null}

      <Dialog
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        open={Boolean(deleting)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete department</DialogTitle>
            <DialogDescription>
              {deleting
                ? `Delete "${deleting.name}"? Members stay in the workspace and simply lose their department.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {remove.error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {remove.error.message}
            </p>
          ) : null}

          <DialogFooter>
            <Button onClick={() => setDeleting(null)} variant="outline">
              Cancel
            </Button>
            <Button
              disabled={remove.isPending}
              onClick={() => {
                if (!deleting) return;
                remove.mutate({
                  organizationId,
                  departmentId: deleting.id,
                });
              }}
              variant="destructive"
            >
              {remove.isPending ? "Deleting…" : "Delete department"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditDepartmentDialog({
  organizationId,
  department,
  onClose,
  onSaved,
}: {
  organizationId: string;
  department: JsonSerialized<DepartmentSummary>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(department.name);
  const [description, setDescription] = useState(department.description ?? "");

  const update = trpc.organization.departments.update.useMutation({
    onSuccess() {
      onSaved();
      onClose();
    },
  });

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit department</DialogTitle>
          <DialogDescription>
            Rename the team or update what it owns.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            update.mutate({
              organizationId,
              departmentId: department.id,
              name: name.trim(),
              description: description.trim(),
            });
          }}
        >
          <Field htmlFor="edit-department-name" label="Name">
            <Input
              id="edit-department-name"
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </Field>

          <Field htmlFor="edit-department-description" label="Description">
            <Textarea
              id="edit-department-description"
              maxLength={500}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              value={description}
            />
          </Field>

          {update.error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {update.error.message}
            </p>
          ) : null}

          <DialogFooter>
            <Button onClick={onClose} type="button" variant="outline">
              Cancel
            </Button>
            <Button disabled={update.isPending || name.trim().length < 2}>
              {update.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
