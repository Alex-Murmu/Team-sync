export type WorkspaceRole = "candidate" | "hiring";

export type DashboardTimeframe =
  | "Last 7 days"
  | "Last 14 days"
  | "Last 30 days"
  | "All time";

export type DashboardNavIcon =
  | "playground"
  | "interviews"
  | "matches"
  | "logs"
  | "resume"
  | "live"
  | "pipelines"
  | "candidates"
  | "queue"
  | "rubrics"
  | "analytics";

export type DashboardTrackerIcon =
  | "applied"
  | "saved"
  | "openings"
  | "shortlisted";

export type DashboardBadgeVariant = "neutral" | "green" | "blue" | "amber";

export interface DashboardNavItem {
  id: string;
  label: string;
  href: string;
  iconName: DashboardNavIcon;
  badge?: number | string;
  active?: boolean;
}

export interface DashboardTrackerItem {
  id: string;
  label: string;
  href: string;
  iconName: DashboardTrackerIcon;
  count: number;
}

export interface DashboardHeroConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCta: string;
  primaryHref: string;
  secondaryCta: string;
  secondaryHref: string;
}

export interface DashboardLineMetric {
  title: string;
  value: string;
  delta: string;
  points: number[];
}

export interface DashboardBarMetric {
  title: string;
  value: string;
  unit: string;
  subtitle: string;
  bars: number[];
  highlightedIndex: number;
}

export interface DashboardBottomCard {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  tabGroup?: string;
}

export interface DashboardRightListItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  progress?: number;
  avatarInitials?: string;
  badgeText: string;
  badgeVariant: DashboardBadgeVariant;
  tabGroup?: string;
}

export interface DashboardQuickStat {
  id: string;
  value: string;
  label: string;
}

export interface DashboardUserInfo {
  name: string;
  email: string;
  initials: string;
}

export interface DashboardConfig {
  roleLabel: string;
  statusText?: string;
  breadcrumb: string;
  topActionLabel: string;
  topActionHref: string;
  navItems: DashboardNavItem[];
  trackerTitle: string;
  trackerItems: DashboardTrackerItem[];
  hero: DashboardHeroConfig;
  filterTabs: string[];
  metricsSectionTitle: string;
  lineMetric: DashboardLineMetric;
  barMetric: DashboardBarMetric;
  bottomCardsTitle: string;
  bottomCards: DashboardBottomCard[];
  rightListTitle: string;
  rightListMode: "skills" | "candidates";
  rightListItems: DashboardRightListItem[];
  quickStats: DashboardQuickStat[];
  user: DashboardUserInfo;
}
