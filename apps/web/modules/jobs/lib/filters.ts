import type {
  EmploymentType,
  ExperienceLevel,
  JobListInput,
  JobSearchParams,
  WorkMode,
} from "@team-sync/types";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  WORK_MODES,
} from "./job";

const first = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

const all = (value: string | string[] | undefined): string[] =>
  Array.isArray(value) ? value : value ? [value] : [];

const oneOf = <T extends string>(
  value: string,
  allowed: readonly T[]
): T | undefined => (allowed.includes(value as T) ? (value as T) : undefined);

const positiveInt = (value: string, min: number, max: number): number | null => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(max, Math.max(min, parsed));
};

export function parseJobFilters(params: JobSearchParams): JobListInput {
  const page = positiveInt(first(params.page), 1, 1000) ?? 1;
  const salaryMin = positiveInt(first(params.salaryMin), 0, 10_000_000);

  return {
    q: first(params.q).slice(0, 120),
    location: first(params.location).slice(0, 120),
    organization: first(params.organization).slice(0, 160),
    workMode: oneOf<WorkMode>(first(params.workMode), WORK_MODES),
    experienceLevel: oneOf<ExperienceLevel>(
      first(params.experienceLevel),
      EXPERIENCE_LEVELS
    ),
    employmentType: oneOf<EmploymentType>(
      first(params.employmentType),
      EMPLOYMENT_TYPES
    ),
    salaryMin: salaryMin ?? undefined,
    skills: all(params.skill)
      .map((skill) => skill.trim())
      .filter((skill) => skill.length > 0 && skill.length <= 40)
      .slice(0, 10),
    sort: first(params.sort) === "salary" ? "salary" : "recent",
    page,
    pageSize: 12,
  };
}

export function jobsHref(
  filters: JobListInput,
  overrides: { page?: number } = {}
): string {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.location) params.set("location", filters.location);
  if (filters.organization) params.set("organization", filters.organization);
  if (filters.workMode) params.set("workMode", filters.workMode);
  if (filters.experienceLevel) {
    params.set("experienceLevel", filters.experienceLevel);
  }
  if (filters.employmentType) {
    params.set("employmentType", filters.employmentType);
  }
  if (filters.salaryMin !== undefined) {
    params.set("salaryMin", String(filters.salaryMin));
  }
  if (filters.sort === "salary") params.set("sort", "salary");
  for (const skill of filters.skills) params.append("skill", skill);

  const page = overrides.page ?? filters.page;
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

export function hasActiveFilters(filters: JobListInput): boolean {
  return Boolean(
    filters.q ||
      filters.location ||
      filters.organization ||
      filters.workMode ||
      filters.experienceLevel ||
      filters.employmentType ||
      filters.salaryMin !== undefined ||
      filters.skills.length > 0
  );
}
