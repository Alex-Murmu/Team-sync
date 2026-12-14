"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@team-sync/ui";

import { useSession } from "@/lib/auth/use-session";
import { trpc } from "@/lib/trpc/react";
import { cn } from "@team-sync/ui";
import { ThemeSwitcher } from "./theme-switcher";
import { NotificationBell } from "@/modules/notifications/components/notifications-list";
import { WorkspaceSwitcher } from "./workspace-switcher";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/jobs", label: "Jobs" },
  { href: "/jobs/recommended", label: "Recommended" },
  { href: "/applications", label: "Applications" },
  { href: "/jobs/manage", label: "Recruiting" },
  { href: "/interviews", label: "Interviews" },
  { href: "/settings/organization", label: "Workspace" },
];

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const utils = trpc.useUtils();
  const { user, isLoading } = useSession();

  const logout = trpc.auth.logout.useMutation({
    onSettled() {
      utils.auth.me.setData(undefined, undefined);
      router.push("/login");
      router.refresh();
    },
  });

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4">
        <Link className="font-semibold tracking-tight text-foreground" href="/">
          Team Sync
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-sm px-3 py-1.5 text-sm",
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <WorkspaceSwitcher enabled={Boolean(user)} />
          <ThemeSwitcher />
          <NotificationBell />
          {isLoading ? (
            <span className="h-4 w-32 animate-pulse rounded bg-muted" />
          ) : user ? (
            <>
              <span className="hidden text-sm text-muted-foreground xl:inline">
                {user.email}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                {logout.isPending ? "Signing out…" : "Sign out"}
              </Button>
            </>
          ) : (
            <>
              <Link
                className="text-sm text-muted-foreground hover:text-foreground"
                href="/login"
              >
                Sign in
              </Link>
              <Link href="/signup">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
