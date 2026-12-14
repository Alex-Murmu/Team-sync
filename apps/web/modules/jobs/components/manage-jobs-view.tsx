"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BriefcaseBusiness,
  Eye,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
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

import type { JobStatus, JsonSerialized, ManagedJob } from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import {
  EMPLOYMENT_TYPE_LABEL,
  EXPERIENCE_LEVEL_LABEL,
  WORK_MODE_LABEL,
  formatJobDate,
  formatSalary,
  isManagerRole,
} from "../lib/job";

export function ManageJobsView() {
  const utils = trpc.useUtils();
  const organizations = trpc.organization.list.useQuery();
  const managerOrganizations = (organizations.data?.organizations ?? []).filter(
    (organization) => isManagerRole(organization.role)
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<JsonSerialized<ManagedJob> | null>(null);

  const activeOrganization =
    managerOrganizations.find(
      (organization) => organization.id === selectedId
    ) ??
    managerOrganizations.find((organization) => organization.isActive) ??
    managerOrganizations[0];

  const jobs = trpc.job.manage.list.useQuery(
    { organizationId: activeOrganization?.id ?? "" },
    { enabled: Boolean(activeOrganization) }
  );

  const refresh = () => {
    utils.job.manage.list.invalidate();
    utils.job.list.invalidate();
  };

  const updateStatus = trpc.job.status.useMutation({ onSuccess: refresh });
  const remove = trpc.job.delete.useMutation({
    onSuccess() {
      setDeleteTarget(null);
      refresh();
    },
  });

  if (organizations.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-9 w-64 animate-pulse rounded bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (managerOrganizations.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-8 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
          <BriefcaseBusiness className="size-6 text-muted-foreground" />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-foreground">
          No hiring workspace yet
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a workspace to post roles, or ask an owner for a recruiter
          seat.
        </p>
        <Button asChild className="mt-5">
          <Link href="/settings/organization">Open workspace settings</Link>
        </Button>
      </div>
    );
  }

  const list = jobs.data?.jobs ?? [];
  const published = list.filter((job) => job.status === "PUBLISHED").length;
  const drafts = list.filter((job) => job.status === "DRAFT").length;
  const saves = list.reduce((total, job) => total + job._count.savedBy, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Recruiting</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            Jobs
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Create roles, tune the description and control what appears on the
            public job board.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {managerOrganizations.length > 1 ? (
            <Select
              onValueChange={(value) => setSelectedId(value)}
              value={activeOrganization?.id}
            >
              <SelectTrigger aria-label="Workspace" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {managerOrganizations.map((organization) => (
                  <SelectItem key={organization.id} value={organization.id}>
                    {organization.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Button asChild>
            <Link href="/jobs/new">
              <Plus />
              New job
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total roles" value={list.length} />
        <Stat label="Published" value={published} />
        <Stat label="Drafts" value={drafts} />
        <Stat label="Saves" value={saves} />
      </div>

      {jobs.error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {jobs.error.message}
        </p>
      ) : null}

      {updateStatus.error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {updateStatus.error.message}
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Details</TableHead>
              <TableHead className="hidden md:table-cell">Salary</TableHead>
              <TableHead className="hidden sm:table-cell">Saves</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && !jobs.isLoading ? (
              <TableRow>
                <TableCell className="py-10 text-center" colSpan={6}>
                  <p className="font-medium text-foreground">
                    No roles in this workspace yet
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Create your first role and save it as a draft.
                  </p>
                  <Button asChild className="mt-4" size="sm">
                    <Link href="/jobs/new">Create a job</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ) : null}

            {list.map((job) => (
              <TableRow key={job.id}>
                <TableCell>
                  <div className="min-w-40">
                    <p className="font-medium text-foreground">{job.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {job.location} · {formatJobDate(job.createdAt)}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <Select
                    disabled={updateStatus.isPending}
                    onValueChange={(value) =>
                      updateStatus.mutate({
                        jobId: job.id,
                        status: value as JobStatus,
                      })
                    }
                    value={job.status}
                  >
                    <SelectTrigger
                      aria-label={`Status for ${job.title}`}
                      className="w-32"
                      size="sm"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DRAFT">Draft</SelectItem>
                      <SelectItem value="PUBLISHED">Published</SelectItem>
                      <SelectItem value="CLOSED">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  <p className="text-sm text-foreground">
                    {WORK_MODE_LABEL[job.workMode]} ·{" "}
                    {EMPLOYMENT_TYPE_LABEL[job.employmentType]}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {EXPERIENCE_LEVEL_LABEL[job.experienceLevel]} ·{" "}
                    {job.skills.length} skills
                  </p>
                </TableCell>
                <TableCell className="hidden text-sm text-foreground md:table-cell">
                  {formatSalary(
                    job.salaryMin,
                    job.salaryMax,
                    job.salaryCurrency
                  )}
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <span className="text-sm text-foreground">
                    {job._count.savedBy}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    {job.status === "PUBLISHED" ? (
                      <Button asChild size="icon-sm" variant="ghost">
                        <Link
                          aria-label={`View public page for ${job.title}`}
                          href={`/jobs/${job.slug}`}
                          target="_blank"
                        >
                          <Eye />
                        </Link>
                      </Button>
                    ) : null}
                    <Button asChild size="icon-sm" variant="ghost">
                      <Link
                        aria-label={`Edit ${job.title}`}
                        href={`/jobs/manage/${job.id}/edit`}
                      >
                        <Pencil />
                      </Link>
                    </Button>
                    <Button
                      aria-label={`Delete ${job.title}`}
                      onClick={() => setDeleteTarget(job)}
                      size="icon-sm"
                      variant="ghost"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        open={Boolean(deleteTarget)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this role?</DialogTitle>
            <DialogDescription>
              “{deleteTarget?.title}” and its bookmarks will be removed. This
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {remove.error ? (
            <p className="text-sm text-destructive">{remove.error.message}</p>
          ) : null}
          <DialogFooter>
            <Button
              onClick={() => setDeleteTarget(null)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={remove.isPending}
              onClick={() => {
                if (deleteTarget) remove.mutate({ jobId: deleteTarget.id });
              }}
              type="button"
              variant="destructive"
            >
              {remove.isPending ? "Deleting…" : "Delete role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
