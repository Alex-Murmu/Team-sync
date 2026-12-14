"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";

export function WorkspaceSwitcher({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const utils = trpc.useUtils();

  const list = trpc.organization.list.useQuery(undefined, {
    enabled,
    staleTime: 60_000,
  });

  const switchOrganization = trpc.organization.switch.useMutation({
    onSuccess() {
      utils.organization.list.invalidate();
      utils.organization.get.invalidate();
      router.refresh();
    },
  });

  if (!enabled || list.isLoading || list.error) return null;

  const organizations = list.data?.organizations ?? [];

  if (organizations.length === 0) {
    return (
      <Link
        className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:inline-flex"
        href="/settings/organization"
      >
        <Building2 className="size-4" />
        Workspace
      </Link>
    );
  }

  const active =
    organizations.find((organization) => organization.isActive) ??
    organizations[0];

  return (
    <Select
      onValueChange={(value) => {
        if (value === active.id) return;
        switchOrganization.mutate({ organizationId: value });
      }}
      value={active.id}
    >
      <SelectTrigger
        aria-label="Active workspace"
        className="hidden h-8 w-44 shrink-0 overflow-hidden [&_span]:min-w-0 [&_span]:truncate sm:flex"
        size="sm"
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <Building2 className="size-4 shrink-0 text-muted-foreground" />
          <SelectValue className="truncate" />
        </span>
      </SelectTrigger>
      <SelectContent>
        {organizations.map((organization) => (
          <SelectItem key={organization.id} value={organization.id}>
            {organization.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
