import type {
  EmploymentType,
  ExperienceLevel,
  JobStatus,
  WorkMode,
} from "@team-sync/types";
import {
  employmentTypeSchema,
  experienceLevelSchema,
  workModeSchema,
} from "@team-sync/validators";

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

export const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

export const EXPERIENCE_LEVEL_LABEL: Record<ExperienceLevel, string> = {
  ENTRY: "Entry level",
  JUNIOR: "Junior",
  MID: "Mid level",
  SENIOR: "Senior",
  LEAD: "Lead",
};

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
};

export const JOB_STATUS_VARIANT: Record<
  JobStatus,
  "default" | "secondary" | "outline" | "success" | "warning"
> = {
  DRAFT: "warning",
  PUBLISHED: "success",
  CLOSED: "outline",
};

export const WORK_MODES: readonly WorkMode[] = workModeSchema.options;
export const EMPLOYMENT_TYPES: readonly EmploymentType[] =
  employmentTypeSchema.options;
export const EXPERIENCE_LEVELS: readonly ExperienceLevel[] =
  experienceLevelSchema.options;

export function formatSalary(
  min: number | null,
  max: number | null,
  currency = "USD"
): string {
  if (min === null && max === null) return "Salary not disclosed";

  const formatter = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
    notation: "compact",
  });

  if (min !== null && max !== null) {
    return `${formatter.format(min)} – ${formatter.format(max)}`;
  }

  return min !== null
    ? `From ${formatter.format(min)}`
    : `Up to ${formatter.format(max ?? 0)}`;
}

export function formatJobDate(value: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function relativeJobDate(value: string | Date | null): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);

  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  if (days < 60) return "Posted last month";

  return `Posted ${Math.floor(days / 30)} months ago`;
}

export function jobExcerpt(description: string, length = 180): string {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (normalized.length <= length) return normalized;
  return `${normalized.slice(0, length).trimEnd()}…`;
}

export function companyInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function isManagerRole(role: string): boolean {
  return role === "OWNER" || role === "ADMIN" || role === "RECRUITER";
}

export function parseSkills(value: string): string[] {
  return value
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean)
    .slice(0, 30);
}
