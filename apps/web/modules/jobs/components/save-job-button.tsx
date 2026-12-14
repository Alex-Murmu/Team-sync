"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@team-sync/ui";

import { useSession } from "@/lib/auth/use-session";
import { trpc } from "@/lib/trpc/react";

export function SaveJobButton({
  jobId,
  path,
  compact = false,
}: {
  jobId: string;
  path: string;
  compact?: boolean;
}) {
  const { isAuthenticated, isLoading } = useSession();
  const utils = trpc.useUtils();

  const ids = trpc.job.saved.ids.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const toggle = trpc.job.saved.toggle.useMutation({
    onSuccess(result) {
      utils.job.saved.ids.setData(undefined, (current) => {
        const jobIds = current?.jobIds ?? [];
        return {
          jobIds: result.saved
            ? Array.from(new Set([...jobIds, jobId]))
            : jobIds.filter((id) => id !== jobId),
        };
      });
      utils.job.saved.list.invalidate();
    },
  });

  if (!isAuthenticated) {
    const label = isLoading ? "Save" : "Sign in to save";
    return (
      <Link
        aria-label={label}
        href={`/login?next=${encodeURIComponent(path)}`}
        title={label}
      >
        <Button
          aria-label={label}
          className={compact ? "size-9" : undefined}
          size={compact ? "icon" : "sm"}
          variant="outline"
        >
          <Heart />
          {compact ? null : "Save"}
        </Button>
      </Link>
    );
  }

  const saved = ids.data?.jobIds.includes(jobId) ?? false;

  return (
    <Button
      aria-label={saved ? "Remove from saved jobs" : "Save job"}
      aria-pressed={saved}
      className={compact ? "size-9" : undefined}
      disabled={toggle.isPending}
      onClick={() => toggle.mutate({ jobId })}
      size={compact ? "icon" : "sm"}
      title={saved ? "Remove from saved jobs" : "Save job"}
      variant={saved ? "secondary" : "outline"}
    >
      <Heart className={saved ? "fill-current" : undefined} />
      {compact ? null : saved ? "Saved" : "Save"}
    </Button>
  );
}
