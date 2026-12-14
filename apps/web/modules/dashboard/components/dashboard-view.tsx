"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  Bell,
  Bookmark,
  BrainCircuit,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  FileText,
  Folder,
  HelpCircle,
  LayoutGrid,
  ListChecks,
  Menu,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Settings,
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";
import type {
  DashboardBadgeVariant,
  DashboardConfig,
  DashboardNavIcon,
  DashboardTimeframe,
  DashboardTrackerIcon,
  ThemeId,
  WorkspaceRole,
} from "@team-sync/types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  cn,
} from "@team-sync/ui";

import { useSession } from "@/lib/auth/use-session";
import { trpc } from "@/lib/trpc/react";
import {
  THEMES,
  setAppTheme,
  useAppTheme,
} from "@/modules/shell/components/theme-switcher";
import { DASHBOARD_CONFIGS, TIMEFRAME_MULTIPLIER } from "./dashboard-data";

const TIMEFRAMES: DashboardTimeframe[] = [
  "Last 7 days",
  "Last 14 days",
  "Last 30 days",
  "All time",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function renderNavIcon(iconName: DashboardNavIcon, active?: boolean) {
  const cls = cn(
    "h-4 w-4 shrink-0",
    active ? "text-sidebar-primary-foreground" : "text-muted-foreground"
  );
  switch (iconName) {
    case "playground":
      return <LayoutGrid className={cls} />;
    case "interviews":
      return <MessageSquare className={cls} />;
    case "matches":
      return <Users className={cls} />;
    case "logs":
    case "resume":
      return <FileText className={cls} />;
    case "live":
      return <Radio className={cls} />;
    case "pipelines":
      return <Briefcase className={cls} />;
    case "candidates":
      return <Users className={cls} />;
    case "queue":
      return <ListChecks className={cls} />;
    case "rubrics":
      return <BrainCircuit className={cls} />;
    case "analytics":
      return <BarChart3 className={cls} />;
  }
}

function renderTrackerIcon(iconName: DashboardTrackerIcon) {
  const cls = "h-4 w-4 shrink-0 text-muted-foreground";
  switch (iconName) {
    case "applied":
      return <CheckCircle2 className={cls} />;
    case "saved":
      return <Bookmark className={cls} />;
    case "openings":
      return <Folder className={cls} />;
    case "shortlisted":
      return <Award className={cls} />;
  }
}

function CircularProgressRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = 9;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <svg className="h-5 w-5 shrink-0 -rotate-90" viewBox="0 0 24 24">
      <circle
        cx="12"
        cy="12"
        r={radius}
        fill="none"
        stroke="var(--border)"
        strokeWidth="2.5"
      />
      <circle
        cx="12"
        cy="12"
        r={radius}
        fill="none"
        stroke="var(--brand-highlight)"
        strokeWidth="2.5"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
    </svg>
  );
}

function SmoothTrendChart({ points }: { points: number[] }) {
  const safePoints = points.length >= 2 ? points : [40, 60];
  const width = 320;
  const height = 84;
  const padX = 8;
  const padY = 10;

  const coords = safePoints.map((val, idx) => {
    const x = padX + (idx / (safePoints.length - 1)) * (width - padX * 2);
    const y =
      height -
      padY -
      (Math.max(0, Math.min(100, val)) / 100) * (height - padY * 2);
    return { x, y };
  });

  const linePath = coords.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[idx - 1];
    const cpX = (prev.x + pt.x) / 2;
    return `${acc} C ${cpX} ${prev.y}, ${cpX} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-24 w-full overflow-visible"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#readinessFill)" />
      <path
        d={linePath}
        fill="none"
        stroke="var(--chart-1)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {coords.map((pt, i) => (
        <circle
          key={i}
          cx={pt.x}
          cy={pt.y}
          r="3.2"
          fill="var(--chart-1)"
          stroke="var(--card)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

const BADGE_VARIANT_STYLES: Record<DashboardBadgeVariant, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  green:
    "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  blue: "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25",
  amber:
    "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
};

interface SidebarBodyProps {
  role: WorkspaceRole;
  data: DashboardConfig;
  trackerOpen: boolean;
  setTrackerOpen: (open: boolean) => void;
  theme: ThemeId;
  onThemeChange: (t: ThemeId) => void;
  onRoleToggle: (next: WorkspaceRole) => void;
  onOpenCommand: () => void;
  onNavigate?: () => void;
}

function SidebarBody({
  role,
  data,
  trackerOpen,
  setTrackerOpen,
  theme,
  onThemeChange,
  onRoleToggle,
  onOpenCommand,
  onNavigate,
}: SidebarBodyProps) {
  return (
    <div className="bg-sidebar text-sidebar-foreground flex h-full flex-col px-3.5 py-4">
      {/* Brand + Workspace Role Switcher */}
      <div className="mb-3.5 px-1">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg transition-opacity hover:opacity-90"
        >
          <div className="bg-primary/10 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/80">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle
                cx="12"
                cy="6"
                r="2.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle
                cx="6.5"
                cy="17"
                r="2.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <circle
                cx="17.5"
                cy="17"
                r="2.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M10.5 8.2L7.8 14.6M13.5 8.2L16.2 14.6M9 17H15"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sidebar-foreground truncate text-[14px] font-semibold leading-tight">
              Team Sync
            </div>
            <div className="text-muted-foreground mt-0.5 flex items-center gap-1 text-[11px]">
              <span className="truncate">{data.roleLabel}</span>
              {data.statusText ? (
                <>
                  <span>•</span>
                  <span className="text-brand-highlight font-medium">
                    {data.statusText}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </Link>

        {/* Role Toggle Tabs */}
        <Tabs
          value={role}
          onValueChange={(val) => onRoleToggle(val as WorkspaceRole)}
          className="mt-3 w-full"
        >
          <TabsList className="bg-muted grid h-8 w-full grid-cols-2 rounded-lg p-0.5">
            <TabsTrigger
              value="candidate"
              className="data-[state=active]:bg-card data-[state=active]:text-foreground h-7 rounded-md text-[11px] font-medium data-[state=active]:shadow-xs"
            >
              Candidate
            </TabsTrigger>
            <TabsTrigger
              value="hiring"
              className="data-[state=active]:bg-card data-[state=active]:text-foreground h-7 rounded-md text-[11px] font-medium data-[state=active]:shadow-xs"
            >
              Hiring Team
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Command Search Trigger */}
      <div className="relative mb-4">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2" />
        <Input
          readOnly
          onClick={onOpenCommand}
          placeholder="Search"
          aria-label="Open quick command search"
          className="border-sidebar-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:ring-ring h-8 cursor-pointer rounded-lg pr-10 pl-8 text-[13px] shadow-none"
        />
        <kbd className="border-border bg-muted text-muted-foreground pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border px-1.5 py-0.5 text-[10px] font-medium">
          ⌘K
        </kbd>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        <div className="text-muted-foreground mb-1.5 px-2 text-[11px] font-medium">
          Main
        </div>
        <nav className="space-y-0.5">
          {data.navItems.map((item) => (
            <Button
              key={item.id}
              asChild
              variant="ghost"
              className={cn(
                "h-9 w-full justify-between rounded-lg px-2.5 text-[13px] font-medium",
                item.active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <Link href={item.href} onClick={onNavigate}>
                <span className="flex items-center gap-2.5">
                  {renderNavIcon(item.iconName, item.active)}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined ? (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "h-5 min-w-5 justify-center rounded-full px-1.5 text-[11px] font-semibold",
                      item.active
                        ? "bg-sidebar-primary-foreground/20 text-sidebar-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {item.badge}
                  </Badge>
                ) : null}
              </Link>
            </Button>
          ))}
        </nav>

        <div className="bg-sidebar-border my-4 h-px w-full" />

        {/* Collapsible Tracker */}
        <div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setTrackerOpen(!trackerOpen)}
            aria-expanded={trackerOpen}
            className="text-muted-foreground hover:text-sidebar-foreground h-7 w-full justify-between px-2 text-[12px] font-medium hover:bg-transparent"
          >
            <span>{data.trackerTitle}</span>
            {trackerOpen ? (
              <ChevronUp className="h-3.5 w-3.5 opacity-70" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            )}
          </Button>

          {trackerOpen ? (
            <div className="mt-1 space-y-0.5">
              {data.trackerItems.map((item) => (
                <Button
                  key={item.id}
                  asChild
                  variant="ghost"
                  className="text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground h-8 w-full justify-between rounded-lg px-2.5 text-[13px] font-normal"
                >
                  <Link href={item.href} onClick={onNavigate}>
                    <span className="flex items-center gap-2.5">
                      {renderTrackerIcon(item.iconName)}
                      <span>{item.label}</span>
                    </span>
                    <Badge
                      variant="secondary"
                      className="bg-muted text-muted-foreground rounded-full px-2 py-0 text-[11px] font-medium"
                    >
                      {item.count}
                    </Badge>
                  </Link>
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Footer Settings + Profile & Live Theme Card */}
      <div className="mt-4">
        <div className="bg-sidebar-border mb-3 h-px w-full" />
        <div className="space-y-0.5">
          <Button
            asChild
            variant="ghost"
            className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground h-8 w-full justify-between rounded-lg px-2.5 text-[13px] font-normal"
          >
            <Link
              href={
                role === "hiring"
                  ? "/settings/organization"
                  : "/settings/profile"
              }
              onClick={onNavigate}
            >
              <span className="flex items-center gap-2.5">
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground h-8 w-full justify-between rounded-lg px-2.5 text-[13px] font-normal"
          >
            <Link href="/messages" onClick={onNavigate}>
              <span className="flex items-center gap-2.5">
                <HelpCircle className="h-4 w-4" />
                <span>Messages</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </Link>
          </Button>
        </div>

        <Card className="border-sidebar-border bg-card mt-3 rounded-xl py-0 shadow-2xs">
          <CardContent className="p-2.5">
            <Link
              href="/settings/profile"
              onClick={onNavigate}
              className="flex items-center gap-2.5 rounded-md transition-opacity hover:opacity-85"
            >
              <div className="bg-primary text-primary-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold">
                {data.user.initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-card-foreground truncate text-[12.5px] font-semibold">
                  {data.user.name}
                </div>
                <div className="text-muted-foreground truncate text-[11px]">
                  {data.user.email}
                </div>
              </div>
            </Link>

            <Tabs
              value={theme}
              onValueChange={(val) => onThemeChange(val as ThemeId)}
              className="mt-2.5 w-full"
            >
              <TabsList className="bg-muted grid h-7 w-full grid-cols-4 rounded-lg p-0.5">
                {(Object.entries(THEMES) as Array<[ThemeId, string]>).map(
                  ([id, label]) => (
                    <TabsTrigger
                      key={id}
                      value={id}
                      className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground h-6 rounded-md px-1 text-[10.5px] font-medium"
                    >
                      {label}
                    </TabsTrigger>
                  )
                )}
              </TabsList>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function TeamSyncDashboard({
  initialRole,
}: {
  initialRole?: WorkspaceRole;
}) {
  const router = useRouter();
  const { user, isLoading } = useSession();
  const theme = useAppTheme();

  const [roleOverride, setRoleOverride] = React.useState<WorkspaceRole | null>(
    initialRole ?? null
  );
  const derivedRole: WorkspaceRole =
    user?.role === "RECRUITER" || user?.role === "ADMIN"
      ? "hiring"
      : "candidate";
  const role = roleOverride ?? derivedRole;

  const [activeTab, setActiveTab] = React.useState<string>(
    DASHBOARD_CONFIGS[role].filterTabs[0]
  );
  const [timeframe, setTimeframe] =
    React.useState<DashboardTimeframe>("Last 14 days");
  const [timeframeOpen, setTimeframeOpen] = React.useState(false);
  const [trackerOpen, setTrackerOpen] = React.useState(true);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  React.useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (e.key === "Escape") {
        setMobileOpen(false);
        setTimeframeOpen(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Live backend data queries
  const completionQuery = trpc.profile.completion.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const interviewsQuery = trpc.interview.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const interviewStatsQuery = trpc.interview.stats.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const savedIdsQuery = trpc.job.saved.ids.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const myAppsQuery = trpc.application.mine.useQuery(
    { page: 1, pageSize: 20, sort: "recent" },
    { enabled: Boolean(user) }
  );
  const orgsQuery = trpc.organization.list.useQuery(undefined, {
    enabled: Boolean(user),
  });
  const notificationsQuery = trpc.notification.list.useQuery(
    { unreadOnly: true, page: 1, pageSize: 10 },
    { enabled: Boolean(user) }
  );

  const orgs = orgsQuery.data?.organizations ?? [];
  const activeOrg =
    orgs.find((o) => o.isActive) ??
    orgs.find(
      (o) =>
        o.role === "OWNER" || o.role === "ADMIN" || o.role === "RECRUITER"
    ) ??
    orgs[0];

  const analyticsQuery = trpc.application.analytics.useQuery(
    { organizationId: activeOrg?.id ?? "" },
    { enabled: Boolean(user && activeOrg && role === "hiring") }
  );
  const orgJobsQuery = trpc.job.manage.list.useQuery(
    { organizationId: activeOrg?.id ?? "" },
    { enabled: Boolean(user && activeOrg && role === "hiring") }
  );

  const data = React.useMemo<DashboardConfig>(() => {
    const base = DASHBOARD_CONFIGS[role];
    const scale = TIMEFRAME_MULTIPLIER[timeframe];
    const userInfo = user
      ? {
          name: user.name,
          email: user.email,
          initials: getInitials(user.name),
        }
      : base.user;

    if (role === "candidate") {
      const completionPct = completionQuery.data?.completion.percentage ?? 0;
      const resumeCount = completionQuery.data?.completion.counts.resumes ?? 0;
      const savedCount = savedIdsQuery.data?.jobIds.length ?? 0;
      const appsTotal = myAppsQuery.data?.total ?? 0;
      const interviews = interviewsQuery.data?.interviews ?? [];
      const stats = interviewStatsQuery.data?.stats;

      const scoredPoints = interviews
        .map((i) => i.overallScore)
        .filter((s): s is number => typeof s === "number")
        .slice(0, 7)
        .reverse();

      const scaledPoints = (
        scoredPoints.length >= 2 ? scoredPoints : base.lineMetric.points
      ).map((p) => Math.min(100, Math.round(p * scale)));

      const scaledBars = base.barMetric.bars.map((b) =>
        Math.min(100, Math.max(12, Math.round(b * scale)))
      );

      return {
        ...base,
        user: userInfo,
        hero: {
          ...base.hero,
          title: user
            ? `Welcome back, ${user.name.split(" ")[0]}`
            : base.hero.title,
        },
        navItems: base.navItems.map((item) => {
          if (item.id === "interviews" && interviews.length > 0) {
            return { ...item, badge: interviews.length };
          }
          if (item.id === "applications" && appsTotal > 0) {
            return { ...item, badge: appsTotal };
          }
          return item;
        }),
        trackerItems: base.trackerItems.map((item) => {
          if (item.id === "applied") return { ...item, count: appsTotal };
          if (item.id === "saved") return { ...item, count: savedCount };
          return item;
        }),
        lineMetric: {
          title: base.lineMetric.title,
          value:
            stats?.averageScore !== null && stats?.averageScore !== undefined
              ? `${stats.averageScore}%`
              : "—",
          delta:
            stats?.bestScore !== null && stats?.bestScore !== undefined
              ? `Best score ${stats.bestScore}%`
              : `${interviews.length} total sessions`,
          points: scaledPoints,
        },
        barMetric: {
          ...base.barMetric,
          value: String(stats?.completed ?? 0),
          unit: stats?.completed === 1 ? "session" : "sessions",
          subtitle: `${interviews.length} started • ${timeframe.toLowerCase()}`,
          bars: scaledBars,
        },
        rightListItems: base.rightListItems.map((item) => {
          if (item.id === "profile-strength") {
            return {
              ...item,
              progress: completionPct,
              badgeText: `${completionPct}%`,
            };
          }
          if (item.id === "resume-parsed") {
            return {
              ...item,
              progress: resumeCount > 0 ? 100 : 15,
              badgeText: resumeCount > 0 ? `${resumeCount} file` : "Upload",
              badgeVariant: resumeCount > 0 ? "green" : "amber",
            };
          }
          if (item.id === "mock-practice") {
            const pct = Math.min(100, (stats?.completed ?? 0) * 25);
            return {
              ...item,
              progress: pct,
              badgeText: `${stats?.completed ?? 0} done`,
            };
          }
          if (item.id === "pipeline-active") {
            return {
              ...item,
              progress: Math.min(100, appsTotal * 20),
              badgeText: `${appsTotal} active`,
            };
          }
          return item;
        }),
        quickStats: [
          {
            id: "qs-profile",
            value: `${completionPct}%`,
            label: "Profile Strength",
          },
          { id: "qs-saved", value: String(savedCount), label: "Saved Roles" },
        ],
      };
    }

    const analytics = analyticsQuery.data;
    const orgJobs = orgJobsQuery.data?.jobs ?? [];
    const publishedCount = orgJobs.filter((j) => j.status === "PUBLISHED").length;
    const totalApps = analytics?.totalApplications ?? 0;
    const funnel = analytics?.funnel;
    const inReviewCount =
      (funnel?.screening ?? 0) + (funnel?.interviewing ?? 0);
    const hiredCount = funnel?.hired ?? 0;

    return {
      ...base,
      user: userInfo,
      statusText: activeOrg?.name ?? base.statusText,
      hero: {
        ...base.hero,
        title: activeOrg
          ? `${activeOrg.name} hiring pipeline`
          : base.hero.title,
      },
      navItems: base.navItems.map((item) => {
        if (item.id === "pipelines" && orgJobs.length > 0) {
          return { ...item, badge: orgJobs.length };
        }
        if (item.id === "candidates" && totalApps > 0) {
          return { ...item, badge: totalApps };
        }
        return item;
      }),
      trackerItems: base.trackerItems.map((item) => {
        if (item.id === "openings") return { ...item, count: publishedCount };
        if (item.id === "shortlisted") return { ...item, count: inReviewCount };
        if (item.id === "hired") return { ...item, count: hiredCount };
        return item;
      }),
      lineMetric: {
        ...base.lineMetric,
        value:
          analytics?.avgAIScore !== null && analytics?.avgAIScore !== undefined
            ? `${analytics.avgAIScore}%`
            : "—",
        delta:
          analytics?.avgTimeToHire !== null &&
          analytics?.avgTimeToHire !== undefined
            ? `Avg ${analytics.avgTimeToHire}d to hire`
            : "Screening rubric average",
        points: base.lineMetric.points.map((p) =>
          Math.min(100, Math.round(p * scale))
        ),
      },
      barMetric: {
        ...base.barMetric,
        value: String(totalApps),
        unit: totalApps === 1 ? "candidate" : "candidates",
        subtitle: `${publishedCount} published roles • ${timeframe.toLowerCase()}`,
        bars: base.barMetric.bars.map((b) =>
          Math.min(100, Math.max(12, Math.round(b * scale)))
        ),
      },
      rightListItems: base.rightListItems.map((item) => {
        if (item.id === "stage-applied") {
          return {
            ...item,
            badgeText: `${funnel?.applied ?? 0} Applied`,
          };
        }
        if (item.id === "stage-screening") {
          return {
            ...item,
            badgeText: `${funnel?.screening ?? 0} Screening`,
          };
        }
        if (item.id === "stage-interview") {
          return {
            ...item,
            badgeText: `${funnel?.interviewing ?? 0} Interview`,
          };
        }
        if (item.id === "stage-offer") {
          return {
            ...item,
            badgeText: `${funnel?.offer ?? 0} Offer`,
          };
        }
        return item;
      }),
      quickStats: [
        {
          id: "qs-total-apps",
          value: String(totalApps),
          label: "Total Applicants",
        },
        { id: "qs-hired", value: String(hiredCount), label: "Offers Hired" },
      ],
    };
  }, [
    role,
    timeframe,
    user,
    completionQuery.data,
    savedIdsQuery.data,
    myAppsQuery.data,
    interviewsQuery.data,
    interviewStatsQuery.data,
    activeOrg,
    analyticsQuery.data,
    orgJobsQuery.data,
  ]);

  const unreadCount = notificationsQuery.data?.unread ?? 0;

  const currentTab = data.filterTabs.includes(activeTab)
    ? activeTab
    : data.filterTabs[0];
  const isAllTab = currentTab === data.filterTabs[0];

  const visibleRightItems = isAllTab
    ? data.rightListItems
    : data.rightListItems.filter((item) => item.tabGroup === currentTab);

  const visibleBottomCards = isAllTab
    ? data.bottomCards
    : data.bottomCards.filter((card) => card.tabGroup === currentTab);

  const commandActions = React.useMemo(() => {
    const items = [
      ...data.navItems.map((nav) => ({
        id: `cmd-nav-${nav.id}`,
        label: nav.label,
        hint: nav.href,
        onSelect: () => router.push(nav.href),
      })),
      {
        id: "cmd-switch-candidate",
        label: "Switch to Candidate Workspace",
        hint: "Role view",
        onSelect: () => handleRoleToggle("candidate"),
      },
      {
        id: "cmd-switch-hiring",
        label: "Switch to Hiring Team Workspace",
        hint: "Role view",
        onSelect: () => handleRoleToggle("hiring"),
      },
    ];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)
    );
  }, [data.navItems, searchQuery, router]);

  function handleRoleToggle(nextRole: WorkspaceRole) {
    setRoleOverride(nextRole);
    setActiveTab(DASHBOARD_CONFIGS[nextRole].filterTabs[0]);
  }

  if (isLoading) {
    return (
      <div className="bg-background text-foreground flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-4xl space-y-4">
          <div className="bg-muted h-10 w-56 animate-pulse rounded-lg" />
          <div className="bg-muted h-44 animate-pulse rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bg-muted h-52 animate-pulse rounded-2xl" />
            <div className="bg-muted h-52 animate-pulse rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="bg-background text-foreground min-h-screen antialiased">
      {/* Global ⌘K Command Search Dialog */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden">
          <DialogHeader className="border-border border-b px-4 py-3">
            <DialogTitle className="text-sm font-medium">
              Quick Command Search
            </DialogTitle>
          </DialogHeader>
          <div className="p-3">
            <div className="relative">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pages, actions, or switch workspace..."
                className="pl-9"
              />
            </div>
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {commandActions.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center text-sm">
                  No results found.
                </p>
              ) : (
                commandActions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => {
                      action.onSelect();
                      setCommandOpen(false);
                      setSearchQuery("");
                    }}
                    className="hover:bg-accent hover:text-accent-foreground flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors"
                  >
                    <span className="font-medium">{action.label}</span>
                    <span className="text-muted-foreground text-xs">
                      {action.hint}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Team Sync Navigation"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="border-sidebar-border bg-sidebar relative z-10 h-full w-[264px] border-r shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="text-muted-foreground hover:text-foreground absolute top-3.5 right-3 z-20 rounded-md p-1"
            >
              <X className="size-4" />
            </button>
            <SidebarBody
              role={role}
              data={data}
              trackerOpen={trackerOpen}
              setTrackerOpen={setTrackerOpen}
              theme={theme}
              onThemeChange={setAppTheme}
              onRoleToggle={handleRoleToggle}
              onNavigate={() => setMobileOpen(false)}
              onOpenCommand={() => {
                setMobileOpen(false);
                setCommandOpen(true);
              }}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="border-sidebar-border bg-sidebar hidden w-[252px] shrink-0 border-r lg:block">
          <div className="sticky top-0 h-screen">
            <SidebarBody
              role={role}
              data={data}
              trackerOpen={trackerOpen}
              setTrackerOpen={setTrackerOpen}
              theme={theme}
              onThemeChange={setAppTheme}
              onRoleToggle={handleRoleToggle}
              onOpenCommand={() => setCommandOpen(true)}
            />
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="bg-background flex-1">
          <div className="mx-auto max-w-[1280px] px-4 py-4 sm:px-7 sm:py-5">
            {/* Top Utility Header */}
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setMobileOpen(true)}
                  className="h-8 w-8 rounded-lg lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="bg-card/80 text-muted-foreground hover:text-foreground h-8 gap-1.5 rounded-lg px-3 text-[13px] font-medium shadow-none"
                >
                  <Link href={role === "hiring" ? "/jobs/manage" : "/jobs"}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>{data.breadcrumb}</span>
                  </Link>
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  className="bg-card relative h-9 w-9 rounded-lg shadow-none"
                  aria-label="Notifications"
                >
                  <Link href="/notifications">
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 ? (
                      <span className="bg-destructive absolute top-2 right-2 h-1.5 w-1.5 rounded-full" />
                    ) : null}
                  </Link>
                </Button>

                <Button
                  asChild
                  className="h-9 gap-1.5 rounded-lg px-3.5 text-[13px] font-medium shadow-xs"
                >
                  <Link href={data.topActionHref}>
                    <Plus className="h-4 w-4" />
                    <span>{data.topActionLabel}</span>
                  </Link>
                </Button>
              </div>
            </header>

            {/* Hero Context Banner */}
            <Card className="bg-hero-radial border-border relative mt-4 overflow-hidden rounded-2xl py-0 shadow-none">
              <svg
                aria-hidden="true"
                viewBox="0 0 600 220"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-3/5 object-cover opacity-35"
                preserveAspectRatio="none"
              >
                <path
                  d="M180 220 L340 95 L460 175 L600 65 L600 220 Z"
                  fill="var(--chart-4)"
                  opacity="0.55"
                />
                <path
                  d="M260 220 L420 120 L530 185 L600 130 L600 220 Z"
                  fill="var(--brand-highlight)"
                  opacity="0.28"
                />
              </svg>

              <CardContent className="relative z-10 p-6 sm:p-7">
                <div className="max-w-2xl">
                  <Badge
                    variant="outline"
                    className="border-border bg-card/85 text-muted-foreground rounded-md px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase"
                  >
                    {data.hero.eyebrow}
                  </Badge>

                  <h1 className="text-foreground mt-2.5 text-2xl font-semibold tracking-tight sm:text-[26px]">
                    {data.hero.title}
                  </h1>

                  <p className="text-muted-foreground mt-1.5 text-[13.5px]">
                    {data.hero.subtitle}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <Button
                      asChild
                      className="h-9 gap-1.5 rounded-lg px-4 text-[13px] font-medium shadow-xs"
                    >
                      <Link href={data.hero.primaryHref}>
                        <Plus className="h-4 w-4" />
                        <span>{data.hero.primaryCta}</span>
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="bg-card/90 h-9 gap-1.5 rounded-lg px-4 text-[13px] font-medium shadow-2xs"
                    >
                      <Link href={data.hero.secondaryHref}>
                        {role === "candidate" ? (
                          <FileText className="text-muted-foreground h-3.5 w-3.5" />
                        ) : (
                          <Settings className="text-muted-foreground h-3.5 w-3.5" />
                        )}
                        <span>{data.hero.secondaryCta}</span>
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Filter Tabs & Timeframe Dropdown */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <Tabs value={currentTab} onValueChange={setActiveTab}>
                <TabsList className="bg-muted h-auto flex-wrap rounded-xl p-1">
                  {data.filterTabs.map((tab) => (
                    <TabsTrigger
                      key={tab}
                      value={tab}
                      className="text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-foreground rounded-lg px-3 py-1.5 text-[12.5px] font-medium data-[state=active]:shadow-2xs"
                    >
                      {tab}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={timeframeOpen}
                  onClick={() => setTimeframeOpen((open) => !open)}
                  className="bg-card text-foreground h-8 gap-2 rounded-lg px-3 text-[12.5px] font-medium shadow-none"
                >
                  <Calendar className="text-muted-foreground h-3.5 w-3.5" />
                  <span>{timeframe}</span>
                  <ChevronDown className="text-muted-foreground h-3.5 w-3.5" />
                </Button>

                {timeframeOpen ? (
                  <div className="border-border bg-popover text-popover-foreground absolute right-0 z-30 mt-1.5 w-40 rounded-lg border p-1 shadow-md">
                    {TIMEFRAMES.map((range) => (
                      <button
                        key={range}
                        type="button"
                        onClick={() => {
                          setTimeframe(range);
                          setTimeframeOpen(false);
                        }}
                        className={cn(
                          "hover:bg-accent hover:text-accent-foreground flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors",
                          timeframe === range && "bg-accent text-accent-foreground"
                        )}
                      >
                        {range}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Asymmetric 12-Column Grid */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left 8 Columns */}
              <div className="space-y-5 lg:col-span-8">
                <div>
                  <div className="text-foreground mb-3 flex items-center gap-2 text-[14px] font-semibold">
                    <BarChart3 className="text-muted-foreground h-4 w-4" />
                    <span>{data.metricsSectionTitle}</span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {/* Metric Card 1: Trend Line */}
                    <Card className="border-border bg-card rounded-2xl py-0 shadow-none">
                      <CardContent className="flex h-full flex-col justify-between p-5">
                        <div>
                          <div className="text-muted-foreground text-[13px] font-medium">
                            {data.lineMetric.title}
                          </div>
                          <div className="text-foreground mt-1.5 text-3xl font-bold tracking-tight">
                            {data.lineMetric.value}
                          </div>
                          <Badge
                            variant="secondary"
                            className="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 mt-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold"
                          >
                            {data.lineMetric.delta}
                          </Badge>
                        </div>

                        <div className="mt-4">
                          <SmoothTrendChart points={data.lineMetric.points} />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Metric Card 2: Bar Histogram */}
                    <Card className="border-border bg-card rounded-2xl py-0 shadow-none">
                      <CardContent className="flex h-full flex-col justify-between p-5">
                        <div>
                          <div className="text-muted-foreground text-[13px] font-medium">
                            {data.barMetric.title}
                          </div>
                          <div className="mt-1.5 flex items-baseline gap-1.5">
                            <span className="text-foreground text-3xl font-bold tracking-tight">
                              {data.barMetric.value}
                            </span>
                            <span className="text-muted-foreground text-[13px] font-medium">
                              {data.barMetric.unit}
                            </span>
                          </div>
                          <p className="text-muted-foreground mt-1 text-[11.5px]">
                            {data.barMetric.subtitle}
                          </p>
                        </div>

                        <div className="mt-5 flex h-24 items-end gap-1.5 pt-2">
                          {data.barMetric.bars.map((heightPct, idx) => {
                            const isHighlighted =
                              idx === data.barMetric.highlightedIndex;
                            return (
                              <div
                                key={idx}
                                style={{ height: `${heightPct}%` }}
                                className={cn(
                                  "flex-1 rounded-t-xs transition-all",
                                  isHighlighted
                                    ? "bg-primary"
                                    : "bg-muted hover:bg-muted-foreground/30"
                                )}
                              />
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Bottom Action / Focus Cards */}
                <div>
                  <div className="text-foreground mb-3 flex items-center gap-2 text-[14px] font-semibold">
                    <Users className="text-muted-foreground h-4 w-4" />
                    <span>{data.bottomCardsTitle}</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    {(visibleBottomCards.length > 0
                      ? visibleBottomCards
                      : data.bottomCards
                    ).map((card) => (
                      <Link key={card.id} href={card.href} className="block">
                        <Card className="border-border bg-card hover:border-foreground/25 h-full rounded-xl py-0 shadow-none transition">
                          <CardContent className="p-4">
                            <div className="text-card-foreground text-[13.5px] font-semibold">
                              {card.title}
                            </div>
                            <div className="text-muted-foreground mt-1 text-[12px]">
                              {card.subtitle}
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 4 Columns */}
              <div className="flex flex-col justify-between space-y-5 lg:col-span-4">
                <div>
                  <div className="text-foreground mb-3 flex items-center gap-2 text-[14px] font-semibold">
                    {data.rightListMode === "skills" ? (
                      <Target className="text-muted-foreground h-4 w-4" />
                    ) : (
                      <Users className="text-muted-foreground h-4 w-4" />
                    )}
                    <span>{data.rightListTitle}</span>
                  </div>

                  <Card className="border-border bg-card overflow-hidden rounded-2xl py-0 shadow-none">
                    <CardContent className="divide-border divide-y p-0">
                      {(visibleRightItems.length > 0
                        ? visibleRightItems
                        : data.rightListItems
                      ).map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className="hover:bg-accent/50 flex items-center justify-between gap-3 px-4 py-3.5 transition-colors"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {data.rightListMode === "skills" &&
                            item.progress !== undefined ? (
                              <CircularProgressRing percent={item.progress} />
                            ) : (
                              <div className="bg-muted text-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold">
                                {item.avatarInitials}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="text-card-foreground truncate text-[13px] font-medium">
                                {item.title}
                              </div>
                              {item.subtitle ? (
                                <div className="text-muted-foreground truncate text-[11.5px]">
                                  {item.subtitle}
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <Badge
                            variant="outline"
                            className={cn(
                              "shrink-0 rounded-md px-2 py-0.5 text-[11.5px] font-semibold",
                              BADGE_VARIANT_STYLES[item.badgeVariant]
                            )}
                          >
                            {item.badgeText}
                          </Badge>
                        </Link>
                      ))}
                    </CardContent>
                  </Card>
                </div>

                {/* Quick Stats */}
                <div>
                  <div className="text-foreground mb-3 flex items-center gap-2 text-[14px] font-semibold">
                    <Zap className="text-muted-foreground h-4 w-4" />
                    <span>Quick Stats</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    {data.quickStats.map((stat) => (
                      <Card
                        key={stat.id}
                        className="border-border bg-card rounded-xl py-0 shadow-none"
                      >
                        <CardContent className="p-4">
                          <div className="text-foreground text-xl font-bold tracking-tight">
                            {stat.value}
                          </div>
                          <div className="text-muted-foreground mt-1 text-[11.5px]">
                            {stat.label}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export function DashboardView() {
  return <TeamSyncDashboard />;
}
