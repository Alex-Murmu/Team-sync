"use client";

import Link from "next/link";
import { Progress } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";

/**
 * Backend-computed profile strength. The same component is used on the
 * dashboard (compact) and in settings (full, with every missing prompt).
 */
export function ProfileCompletion({
  variant = "full",
}: {
  variant?: "full" | "compact";
}) {
  const { data, isLoading } = trpc.profile.completion.useQuery();

  if (isLoading) {
    return <div className="h-24 animate-pulse rounded-xl bg-muted" />;
  }

  if (!data) return null;

  const { percentage, missing, counts } = data.completion;

  if (variant === "compact") {
    return (
      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-foreground">Profile strength</h2>
            <p className="text-sm text-muted-foreground">
              {missing.length === 0
                ? "Your profile is complete — recruiters can see the full picture."
                : `${missing.length} step${missing.length === 1 ? "" : "s"} left: ${missing[0]}`}
            </p>
          </div>
          <span className="text-2xl font-semibold tabular-nums text-foreground">
            {percentage}%
          </span>
        </div>

        <Progress className="mt-4" value={percentage} />

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span>{counts.resumes} resume{counts.resumes === 1 ? "" : "s"}</span>
          <span aria-hidden>·</span>
          <span>{counts.experiences} role{counts.experiences === 1 ? "" : "s"}</span>
          <span aria-hidden>·</span>
          <span>{counts.skills} skill{counts.skills === 1 ? "" : "s"}</span>
          <Link
            className="ml-auto font-medium text-foreground underline-offset-4 hover:underline"
            href="/settings/profile#resume"
          >
            {missing.length === 0 ? "Review profile" : "Finish profile"}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold text-foreground">Profile strength</h2>
          <p className="text-sm text-muted-foreground">
            Complete more sections to improve your matches and applications.
          </p>
        </div>
        <span className="text-2xl font-semibold tabular-nums text-foreground">
          {percentage}%
        </span>
      </div>

      <Progress className="mt-4" value={percentage} />

      {missing.length > 0 ? (
        <ul className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          {missing.map((item) => (
            <li className="flex items-start gap-2" key={item}>
              <span
                aria-hidden
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-highlight"
              />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          Everything is filled in. Nice work.
        </p>
      )}
    </section>
  );
}
