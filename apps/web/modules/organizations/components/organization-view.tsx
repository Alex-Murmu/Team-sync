"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@team-sync/ui";

import type { JsonSerialized, OrganizationSummary } from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import {
  ROLE_DESCRIPTION,
  ROLE_LABEL,
  ROLE_VARIANT,
  initials,
} from "../lib/organization";
import { CreateOrganizationForm } from "./create-organization-form";
import { DepartmentsPanel } from "./departments-panel";
import { InvitationsPanel } from "./invitations-panel";
import { MembersPanel } from "./members-panel";
import { OrganizationSettingsPanel } from "./organization-settings-panel";

export function OrganizationView() {
  const utils = trpc.useUtils();
  const list = trpc.organization.list.useQuery();
  const [creating, setCreating] = useState(false);

  const switchOrganization = trpc.organization.switch.useMutation({
    onSuccess() {
      utils.organization.list.invalidate();
      utils.organization.get.invalidate();
    },
  });

  if (list.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-36 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (list.error) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {list.error.message}
      </p>
    );
  }

  const organizations = list.data?.organizations ?? [];

  if (organizations.length === 0) {
    return (
      <div className="space-y-8">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Workspace</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            Bring your hiring team together
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Create a workspace to invite interviewers, organize departments and
            control who can manage candidates.
          </p>
        </div>
        <CreateOrganizationForm />
      </div>
    );
  }

  const active =
    organizations.find((organization) => organization.isActive) ??
    organizations[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Workspace</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
            Team &amp; access
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Manage members, invitations, departments and workspace settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {organizations.length > 1 ? (
            <Select
              onValueChange={(value) => {
                if (value === active.id) return;
                switchOrganization.mutate({ organizationId: value });
              }}
              value={active.id}
            >
              <SelectTrigger
                aria-label="Switch workspace"
                className="w-44 overflow-hidden [&_span]:min-w-0 [&_span]:truncate sm:w-52"
              >
                <SelectValue className="truncate" />
              </SelectTrigger>
              <SelectContent>
                {organizations.map((organization) => (
                  <SelectItem key={organization.id} value={organization.id}>
                    {organization.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          <Button onClick={() => setCreating((value) => !value)} variant="outline">
            {creating ? "Close" : "New workspace"}
          </Button>
        </div>
      </div>

      {creating ? (
        <CreateOrganizationForm onCreated={() => setCreating(false)} />
      ) : null}

      <OrganizationSwitcherCard
        active={active}
        organizations={organizations}
        switching={switchOrganization.isPending}
      />

      <OrganizationDetail
        key={active.id}
        organizationId={active.id}
        summary={active}
      />
    </div>
  );
}

function OrganizationSwitcherCard({
  active,
  organizations,
  switching,
}: {
  active: JsonSerialized<OrganizationSummary>;
  organizations: JsonSerialized<OrganizationSummary>[];
  switching: boolean;
}) {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-5">
      {active.logoUrl ? (
        // Logos are user-provided URLs, so a plain img keeps next/image config
        // out of the workspace flow.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt=""
          className="size-12 rounded-lg border border-border object-cover"
          src={active.logoUrl}
        />
      ) : (
        <span className="flex size-12 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
          {initials(active.name)}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="truncate text-lg font-semibold text-foreground">
            {active.name}
          </h2>
          <Badge variant={ROLE_VARIANT[active.role]}>
            {ROLE_LABEL[active.role]}
          </Badge>
          {switching ? (
            <span className="text-xs text-muted-foreground">Switching…</span>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          /{active.slug} · {active.memberCount}{" "}
          {active.memberCount === 1 ? "member" : "members"} ·{" "}
          {active.departmentCount}{" "}
          {active.departmentCount === 1 ? "department" : "departments"}
          {organizations.length > 1 ? ` · ${organizations.length} workspaces` : ""}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {ROLE_DESCRIPTION[active.role]}
        </p>
      </div>

      {active.website ? (
        <a
          className="text-sm text-primary underline-offset-4 hover:underline"
          href={active.website}
          rel="noreferrer"
          target="_blank"
        >
          Visit website
        </a>
      ) : null}
    </section>
  );
}

function OrganizationDetail({
  organizationId,
  summary,
}: {
  organizationId: string;
  summary: JsonSerialized<OrganizationSummary>;
}) {
  const detail = trpc.organization.get.useQuery({ organizationId });

  if (detail.isLoading) {
    return <div className="h-72 animate-pulse rounded-xl bg-muted" />;
  }

  if (detail.error || !detail.data) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {detail.error?.message ?? "Could not load this workspace."}
      </p>
    );
  }

  const { organization, viewerRole, canManage, members, departments, invitations } =
    detail.data;

  return (
    <Tabs defaultValue="members" className="gap-4">
      <div className="max-w-full overflow-x-auto">
        <TabsList className="h-auto flex-wrap gap-1 sm:h-9 sm:flex-nowrap">
          <TabsTrigger value="members">Members ({members.length})</TabsTrigger>
          <TabsTrigger value="departments">
            Departments ({departments.length})
          </TabsTrigger>
          {canManage ? (
            <TabsTrigger value="invitations">
              Invitations ({invitations.length})
            </TabsTrigger>
          ) : null}
          {canManage ? (
            <TabsTrigger value="settings">Settings</TabsTrigger>
          ) : null}
        </TabsList>
      </div>

      <TabsContent value="members">
        <MembersPanel
          canManage={canManage}
          departments={departments}
          members={members}
          organizationId={organizationId}
          viewerRole={viewerRole}
        />
      </TabsContent>

      <TabsContent value="departments">
        <DepartmentsPanel
          canManage={canManage}
          departments={departments}
          organizationId={organizationId}
        />
      </TabsContent>

      {canManage ? (
        <TabsContent value="invitations">
          <InvitationsPanel
            departments={departments}
            invitations={invitations}
            organizationId={organizationId}
            viewerRole={viewerRole}
          />
        </TabsContent>
      ) : null}

      {canManage ? (
        <TabsContent value="settings">
          <OrganizationSettingsPanel
            logoUrl={organization.logoUrl}
            name={organization.name}
            organizationId={organizationId}
            slug={organization.slug}
            website={organization.website}
          />
        </TabsContent>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Viewing as {ROLE_LABEL[viewerRole]}
        {summary.memberCount === 0 ? "" : " · permissions are enforced by the API"}
      </p>
    </Tabs>
  );
}
