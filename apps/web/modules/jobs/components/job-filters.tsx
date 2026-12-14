"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@team-sync/ui";

import type {
  EmploymentType,
  ExperienceLevel,
  JobListInput,
  WorkMode,
} from "@team-sync/types";
import {
  EMPLOYMENT_TYPE_LABEL,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVEL_LABEL,
  EXPERIENCE_LEVELS,
  WORK_MODE_LABEL,
  WORK_MODES,
} from "../lib/job";

export function JobFilters({ filters }: { filters: JobListInput }) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q);
  const [location, setLocation] = useState(filters.location);
  const [workMode, setWorkMode] = useState<WorkMode | "">(filters.workMode ?? "");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | "">(
    filters.experienceLevel ?? ""
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">(
    filters.employmentType ?? ""
  );
  const [salaryMin, setSalaryMin] = useState(
    filters.salaryMin !== undefined ? String(filters.salaryMin) : ""
  );
  const [skills, setSkills] = useState(filters.skills.join(", "));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (location.trim()) params.set("location", location.trim());
    if (filters.organization) params.set("organization", filters.organization);
    if (workMode) params.set("workMode", workMode);
    if (experienceLevel) params.set("experienceLevel", experienceLevel);
    if (employmentType) params.set("employmentType", employmentType);
    if (salaryMin) params.set("salaryMin", salaryMin);
    if (filters.sort === "salary") params.set("sort", "salary");
    for (const skill of skills
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)) {
      params.append("skill", skill);
    }

    const query = params.toString();
    router.push(query ? `/jobs?${query}` : "/jobs");
  }

  function reset() {
    setQ("");
    setLocation("");
    setWorkMode("");
    setExperienceLevel("");
    setEmploymentType("");
    setSalaryMin("");
    setSkills("");
    router.push("/jobs");
  }

  return (
    <form
      className="space-y-5 rounded-xl border border-border bg-card p-5"
      onSubmit={handleSubmit}
    >
      <div>
        <h2 className="text-sm font-semibold text-foreground">Refine results</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Filters apply instantly to the public job board.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-q">Keyword</Label>
        <Input
          id="filter-q"
          onChange={(event) => setQ(event.target.value)}
          placeholder="Role, skill or company"
          value={q}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-location">Location</Label>
        <Input
          id="filter-location"
          onChange={(event) => setLocation(event.target.value)}
          placeholder="City or country"
          value={location}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-work-mode">Work mode</Label>
        <Select
          onValueChange={(value) =>
            setWorkMode(value === "any" ? "" : (value as WorkMode))
          }
          value={workMode || "any"}
        >
          <SelectTrigger aria-label="Work mode" id="filter-work-mode">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any mode</SelectItem>
            {WORK_MODES.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {WORK_MODE_LABEL[mode]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-level">Experience</Label>
        <Select
          onValueChange={(value) =>
            setExperienceLevel(
              value === "any" ? "" : (value as ExperienceLevel)
            )
          }
          value={experienceLevel || "any"}
        >
          <SelectTrigger aria-label="Experience level" id="filter-level">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any level</SelectItem>
            {EXPERIENCE_LEVELS.map((level) => (
              <SelectItem key={level} value={level}>
                {EXPERIENCE_LEVEL_LABEL[level]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-type">Employment type</Label>
        <Select
          onValueChange={(value) =>
            setEmploymentType(
              value === "any" ? "" : (value as EmploymentType)
            )
          }
          value={employmentType || "any"}
        >
          <SelectTrigger aria-label="Employment type" id="filter-type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any type</SelectItem>
            {EMPLOYMENT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {EMPLOYMENT_TYPE_LABEL[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-salary">Minimum salary</Label>
        <Input
          id="filter-salary"
          min={0}
          onChange={(event) => setSalaryMin(event.target.value)}
          placeholder="e.g. 60000"
          type="number"
          value={salaryMin}
        />
        <p className="text-xs text-muted-foreground">
          Matches roles whose range reaches this amount.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="filter-skills">Skills</Label>
        <Input
          id="filter-skills"
          onChange={(event) => setSkills(event.target.value)}
          placeholder="TypeScript, Postgres"
          value={skills}
        />
        <p className="text-xs text-muted-foreground">
          Comma-separated. Roles must list every skill.
        </p>
      </div>

      <div className="flex gap-2">
        <Button className="flex-1" type="submit">
          Apply filters
        </Button>
        <Button onClick={reset} type="button" variant="outline">
          Reset
        </Button>
      </div>
    </form>
  );
}
