"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  Compass,
  Menu,
  Mic,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  Button,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  cn,
  navigationMenuTriggerStyle,
} from "@team-sync/ui";
import { useSession } from "@/lib/auth/use-session";

interface NavItem {
  title: string;
  href: string;
  description: string;
  icon: LucideIcon;
}

const CANDIDATE_ITEMS: NavItem[] = [
  {
    title: "Browse Open Roles",
    href: "/jobs",
    description: "Filter roles by skills, location, work mode, and salary.",
    icon: BriefcaseBusiness,
  },
  {
    title: "AI Mock Interviews",
    href: "/interviews",
    description: "Practice tailored technical interviews with instant scoring.",
    icon: Mic,
  },
  {
    title: "Matched Jobs",
    href: "/jobs/recommended",
    description: "See resume-matched roles and skill-gap insights.",
    icon: Sparkles,
  },
  {
    title: "My Applications",
    href: "/applications",
    description: "Track pipeline progress, interview slots, and offers.",
    icon: ClipboardList,
  },
];

const HIRING_ITEMS: NavItem[] = [
  {
    title: "Manage Roles",
    href: "/jobs/manage",
    description: "Create, publish, and organize open positions for your team.",
    icon: Compass,
  },
  {
    title: "Candidate Pipeline",
    href: "/recruiter/applications",
    description: "Review AI screening reports, feedback, and decisions.",
    icon: Users,
  },
  {
    title: "Hiring Analytics",
    href: "/recruiter/analytics",
    description: "Measure funnel conversion and stage velocity.",
    icon: BarChart3,
  },
  {
    title: "Workspaces & Teams",
    href: "/settings/organization",
    description: "Manage departments, roles, and team invitations.",
    icon: Building2,
  },
];

const triggerClass = cn(
  navigationMenuTriggerStyle(),
  "h-8 flex-row bg-transparent px-3 text-sm text-muted-foreground hover:bg-accent/70 hover:text-foreground focus:bg-accent/70 data-[state=open]:bg-accent/70 data-[state=open]:text-foreground"
);

export function Header() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { isAuthenticated } = useSession();

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="pointer-events-auto mx-auto flex h-14 w-full max-w-5xl items-center justify-between rounded-2xl  px-3   sm:px-4 md:grid md:grid-cols-[1fr_auto_1fr]">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 justify-self-start rounded-lg px-1.5 py-1 text-sm font-semibold tracking-tight text-foreground transition-opacity hover:opacity-90"
        >
          <span>Team Sync</span>
        </Link>

        {/* Centered Desktop Navigation */}
        <NavigationMenu
          viewport={false}
          className="hidden justify-self-center md:flex"
        >
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger className={triggerClass}>
                Candidates
              </NavigationMenuTrigger>
              <NavigationMenuContent className="md:left-1/2 md:-translate-x-1/2">
                <ul className="grid w-[420px] gap-1.5 p-1 lg:w-[480px] lg:grid-cols-2">
                  {CANDIDATE_ITEMS.map((item) => (
                    <NavListItem key={item.href} item={item} />
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuTrigger className={triggerClass}>
                Hiring Teams
              </NavigationMenuTrigger>
              <NavigationMenuContent className="md:left-1/2 md:-translate-x-1/2">
                <ul className="grid w-[420px] gap-1.5 p-1 lg:w-[480px] lg:grid-cols-2">
                  {HIRING_ITEMS.map((item) => (
                    <NavListItem key={item.href} item={item} />
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuLink className={triggerClass} asChild>
                <Link href="/jobs">Jobs</Link>
              </NavigationMenuLink>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuLink className={triggerClass} asChild>
                <Link href="/interviews/new">Practice AI</Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>

        {/* Right Actions & Mobile Menu Toggle */}
        <div className="flex items-center gap-2 justify-self-end">
          {isAuthenticated ? (
            <Button asChild size="sm" className="rounded-xl">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:inline-flex"
              >
                Sign in
              </Link>
              <Button asChild size="sm" className="rounded-xl">
                <Link href="/signup">Get started</Link>
              </Button>
            </>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-landing-nav"
            onClick={() => setMobileOpen((open) => !open)}
            className="inline-flex size-9 items-center justify-center rounded-xl border border-border/70 bg-card/80 text-foreground transition-colors hover:bg-accent md:hidden"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Menu */}
      {mobileOpen ? (
        <nav
          id="mobile-landing-nav"
          aria-label="Mobile navigation"
          className="pointer-events-auto mx-auto mt-2 max-h-[calc(100vh-5.5rem)] w-full max-w-5xl overflow-y-auto rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur-md md:hidden"
        >
          <div className="space-y-4">
            <MobileSection
              title="Candidates"
              items={CANDIDATE_ITEMS}
              onNavigate={() => setMobileOpen(false)}
            />
            <MobileSection
              title="Hiring Teams"
              items={HIRING_ITEMS}
              onNavigate={() => setMobileOpen(false)}
            />
            {!isAuthenticated ? (
              <div className="flex items-center gap-2 border-t border-border pt-3">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-xl"
                >
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    Sign in
                  </Link>
                </Button>
                <Button asChild size="sm" className="flex-1 rounded-xl">
                  <Link href="/signup" onClick={() => setMobileOpen(false)}>
                    Get started
                  </Link>
                </Button>
              </div>
            ) : null}
          </div>
        </nav>
      ) : null}
    </header>
  );
}

function NavListItem({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <li>
      <NavigationMenuLink asChild>
        <Link
          href={item.href}
          className="group flex flex-row items-start gap-3 rounded-lg p-2.5 text-sm transition-colors hover:bg-accent"
        >
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center  text-muted-foreground transition-colors group-hover:text-foreground">
            <Icon className="size-4" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="leading-none font-medium text-foreground">
              {item.title}
            </span>
            <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">
              {item.description}
            </span>
          </span>
        </Link>
      </NavigationMenuLink>
    </li>
  );
}

function MobileSection({
  title,
  items,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  onNavigate: () => void;
}) {
  return (
    <div>
      <p className="px-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {title}
      </p>
      <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent"
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="font-medium">{item.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
