"use client";

import Link from "next/link";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import {
  formatJobDate,
  isManagerRole,
} from "@/modules/jobs/lib/job";

const STAGE_ORDER = [
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
] as const;

const STAGE_LABEL: Record<string, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  HIRED: "Hired",
  REJECTED: "Rejected",
};

const STAGE_VARIANT: Record<string, "default" | "secondary" | "outline" | "success" | "warning" | "destructive"> = {
  APPLIED: "default",
  SCREENING: "secondary",
  INTERVIEW: "outline",
  OFFER: "success",
  HIRED: "success",
  REJECTED: "destructive",
};

export function RecruiterApplications() {
  const organizations = trpc.organization.list.useQuery();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const managerOrganizations = (
    organizations.data?.organizations ?? []
  ).filter((organization) => isManagerRole(organization.role));

  const activeOrganization =
    managerOrganizations.find(
      (organization) => organization.id === selectedId
    ) ??
    managerOrganizations.find((organization) => organization.isActive) ??
    managerOrganizations[0];

  const stats = trpc.application.org.stats.useQuery(
    { organizationId: activeOrganization?.id ?? "" },
    { enabled: Boolean(activeOrganization) }
  );

  const applications = trpc.application.org.list.useQuery(
    {
      organizationId: activeOrganization?.id ?? "",
      sort: "recent",
      page: 1,
      pageSize: 25,
    },
    { enabled: Boolean(activeOrganization) }
  );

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
        <h1 className="text-xl font-semibold text-foreground">
          No hiring workspace yet
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a workspace to start receiving applications.
        </p>
      </div>
    );
  }

  const list = applications.data?.applications ?? [];
  const byStatus = stats.data?.byStatus ?? {};
  const total = stats.data?.total ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Recruiting
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            Applications
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Review applicants, move them through the hiring pipeline, and keep
            every stage change audited.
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
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Total applications" value={total} />
        <StatCard
          label="Applied"
          value={byStatus.APPLIED ?? 0}
        />
        <StatCard
          label="In review"
          value={
            (byStatus.SCREENING ?? 0) + (byStatus.INTERVIEW ?? 0)
          }
        />
        <StatCard
          label="Offers & hires"
          value={(byStatus.OFFER ?? 0) + (byStatus.HIRED ?? 0)}
        />
      </div>

      <Tabs defaultValue="pipeline" className="gap-6">
        <TabsList>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="recent">Recent applications</TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline">
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            {STAGE_ORDER.map((stage) => (
              <PipelineColumn
                key={stage}
                stage={stage}
                applications={list.filter(
                  (application) => application.status === stage
                )}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="recent">
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Applied</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell className="py-10 text-center" colSpan={5}>
                      <p className="text-muted-foreground">
                        No applications yet.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : null}
                {list.map((application) => (
                  <TableRow key={application.id}>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {application.candidate.name}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {application.candidate.email}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Link
                        className="font-medium text-foreground hover:underline"
                        href={`/jobs/${application.job.slug}`}
                      >
                        {application.job.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {application.job.organization.name}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STAGE_VARIANT[application.status]}>
                        {STAGE_LABEL[application.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground text-right">
                      {formatJobDate(application.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-2xl font-semibold tracking-tight text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function PipelineColumn({
  stage,
  applications,
}: {
  stage: (typeof STAGE_ORDER)[number];
  applications: Array<{
    id: string;
    status: string;
    job: { title: string; slug: string };
    candidate: { name: string; email: string };
    createdAt: string;
    updatedAt: string;
  }>;
}) {
  const [open, setOpen] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const status = trpc.application.status.useMutation({
    onSuccess() {
      utils.application.org.list.invalidate();
      utils.application.org.stats.invalidate();
    },
  });

  const isPending = status.isPending;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground truncate">
          {STAGE_LABEL[stage]}
        </h3>
        <span className="text-xs font-medium text-muted-foreground">
          {applications.length}
        </span>
      </div>
      <div className="flex-1 min-w-0 rounded-xl border border-border bg-card p-3">
        {applications.length === 0 ? (
          <div className="h-24 flex items-center justify-center rounded-lg border-2 border-dashed border-border/50 text-xs text-muted-foreground">
            Empty
          </div>
        ) : (
          <div className="space-y-2">
            {applications.map((application) => (
              <div
                key={application.id}
                className="rounded-lg border border-border bg-background p-2 text-xs cursor-pointer transition-colors"
              >
                <div className="font-medium text-foreground truncate">
                  {application.candidate.name}
                </div>
                <div className="truncate text-muted-foreground">
                  {application.job.title}
                </div>
                <div className="mt-1 flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpen(application.id)}
                    disabled={isPending}
                  >
                    Change stage
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {open ? (
        <StatusDialog
          applicationId={open}
          currentStatus={
            applications.find((a) => a.id === open)?.status ?? ""
          }
          onClose={() => setOpen(null)}
          onStatusChange={(toStatus) => {
            setOpen(null);
            status.mutate({
              applicationId: open,
              status: toStatus,
              note: `Moved to ${STAGE_LABEL[toStatus]}`,
            });
          }}
        />
      ) : null}
    </div>
  );
}

function StatusDialog({
  applicationId,
  currentStatus,
  onClose,
  onStatusChange,
}: {
  applicationId: string;
  currentStatus: string;
  onClose: () => void;
  onStatusChange: (toStatus: (typeof STAGE_ORDER)[number]) => void;
}) {
  const isOpen = applicationId !== "";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) onClose();
    }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change application stage</DialogTitle>
          <DialogDescription>
            Select the new pipeline stage for this application.
          </DialogDescription>
        </DialogHeader>
        <Select
          onValueChange={(value) =>
            onStatusChange(value as (typeof STAGE_ORDER)[number])
          }
          value={currentStatus}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a stage" />
          </SelectTrigger>
          <SelectContent>
            {STAGE_ORDER.map((stage) => (
              <SelectItem key={stage} value={stage}>
                {STAGE_LABEL[stage]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button
            onClick={() => {
              const next =
                STAGE_ORDER[
                  (STAGE_ORDER.indexOf(
                    currentStatus as (typeof STAGE_ORDER)[number]
                  ) +
                    1) %
                    STAGE_ORDER.length
                ];
              onStatusChange(
              next as (typeof STAGE_ORDER)[number]
            );
            }}
            type="button"
          >
            Advance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
