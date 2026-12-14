"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import {
  Badge,
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@team-sync/ui";

import type {
  EmploymentType,
  ExperienceLevel,
  JobRecord,
  JobStatus,
  JsonSerialized,
  OrganizationOption,
  WorkMode,
} from "@team-sync/types";
import { trpc } from "@/lib/trpc/react";
import {
  EMPLOYMENT_TYPE_LABEL,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVEL_LABEL,
  EXPERIENCE_LEVELS,
  JOB_STATUS_LABEL,
  WORK_MODE_LABEL,
  WORK_MODES,
  formatSalary,
  parseSkills,
} from "../lib/job";
import { Field } from "./field";

const STEPS = [
  { title: "Role basics", description: "Title, location and working style" },
  { title: "Description", description: "The job description and skills" },
  { title: "Compensation", description: "Salary range and visibility" },
];

function toNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function JobForm({
  mode,
  organizations,
  defaultOrganizationId,
  jobId,
  initial,
}: {
  mode: "create" | "edit";
  organizations: OrganizationOption[];
  defaultOrganizationId: string;
  jobId?: string;
  initial?: JsonSerialized<JobRecord>;
}) {
  const router = useRouter();
  const utils = trpc.useUtils();

  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState("");

  const [organizationId, setOrganizationId] = useState(
    initial?.organizationId ?? defaultOrganizationId
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [workMode, setWorkMode] = useState<WorkMode>(
    initial?.workMode ?? "ONSITE"
  );
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    initial?.employmentType ?? "FULL_TIME"
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    initial?.experienceLevel ?? "MID"
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [requirements, setRequirements] = useState(initial?.requirements ?? "");
  const [skillsText, setSkillsText] = useState(
    initial?.skills.join(", ") ?? ""
  );
  const [salaryMin, setSalaryMin] = useState(
    initial?.salaryMin !== null && initial?.salaryMin !== undefined
      ? String(initial.salaryMin)
      : ""
  );
  const [salaryMax, setSalaryMax] = useState(
    initial?.salaryMax !== null && initial?.salaryMax !== undefined
      ? String(initial.salaryMax)
      : ""
  );
  const [salaryCurrency, setSalaryCurrency] = useState(
    initial?.salaryCurrency ?? "USD"
  );
  const [status, setStatus] = useState<JobStatus>(initial?.status ?? "DRAFT");
  const [skillInput, setSkillInput] = useState("");

  const refresh = () => {
    utils.job.manage.list.invalidate();
    utils.job.list.invalidate();
  };

  const create = trpc.job.create.useMutation({
    onSuccess() {
      refresh();
      router.push("/jobs/manage");
      router.refresh();
    },
  });
  const update = trpc.job.update.useMutation({
    onSuccess() {
      refresh();
      router.push("/jobs/manage");
      router.refresh();
    },
  });

  const pending = create.isPending || update.isPending;
  const mutationError = create.error ?? update.error;
  const skills = parseSkills(skillsText);

  function validateStep(index: number): string {
    if (index === 0) {
      if (title.trim().length < 2) return "Add a job title with at least 2 characters.";
      if (location.trim().length < 2) {
        return "Add a location, or write Remote for distributed roles.";
      }
    }

    if (index === 1 && description.trim().length < 30) {
      return "The job description needs at least 30 characters.";
    }

    if (index === 2) {
      const min = toNumber(salaryMin);
      const max = toNumber(salaryMax);
      if (min !== null && max !== null && max < min) {
        return "Maximum salary must be at least the minimum salary.";
      }
      if (
        salaryCurrency.trim().length !== 3 ||
        !/^[A-Za-z]{3}$/.test(salaryCurrency.trim())
      ) {
        return "Use a 3-letter currency code such as USD or EUR.";
      }
    }

    return "";
  }

  function next() {
    const error = validateStep(step);
    if (error) {
      setStepError(error);
      return;
    }
    setStepError("");
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  }

  function back() {
    setStepError("");
    setStep((current) => Math.max(0, current - 1));
  }

  function addSkill() {
    const addition = skillInput.trim();
    if (!addition) return;
    const nextSkills = Array.from(new Set([...skills, addition]));
    setSkillsText(nextSkills.join(", "));
    setSkillInput("");
  }

  function removeSkill(skill: string) {
    setSkillsText(skills.filter((entry) => entry !== skill).join(", "));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validateStep(2);
    if (error) {
      setStepError(error);
      return;
    }

    const payload = {
      organizationId,
      title: title.trim(),
      description: description.trim(),
      requirements: requirements.trim(),
      skills,
      employmentType,
      experienceLevel,
      workMode,
      location: location.trim(),
      salaryMin: toNumber(salaryMin),
      salaryMax: toNumber(salaryMax),
      salaryCurrency: salaryCurrency.trim().toUpperCase(),
      status,
    };

    if (mode === "create") {
      create.mutate(payload);
    } else if (jobId) {
      update.mutate({ ...payload, jobId });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Job posting</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">
          {mode === "create" ? "Create a role" : "Edit role"}
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Three short steps. Save a draft while you polish the description, then
          publish it to the public job board.
        </p>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((item, index) => {
          const active = index === step;
          const complete = index < step;
          return (
            <li
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                active
                  ? "border-foreground/30 bg-card"
                  : "border-border bg-card/60"
              }`}
              key={item.title}
            >
              <span
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  complete
                    ? "bg-primary text-primary-foreground"
                    : active
                      ? "border border-foreground text-foreground"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {complete ? <Check className="size-3.5" /> : index + 1}
              </span>
              <div>
                <p
                  className={`text-sm font-medium ${
                    active || complete ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {item.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <form
        className="rounded-xl border border-border bg-card p-6"
        onSubmit={handleSubmit}
      >
        {step === 0 ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field htmlFor="job-title" label="Job title">
                <Input
                  id="job-title"
                  maxLength={140}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Senior Backend Engineer"
                  value={title}
                />
              </Field>
            </div>

            <Field
              hint="Choose the workspace this role belongs to."
              htmlFor="job-organization"
              label="Workspace"
            >
              <Select
                disabled={mode === "edit" || organizations.length === 1}
                onValueChange={setOrganizationId}
                value={organizationId}
              >
                <SelectTrigger aria-label="Workspace" id="job-organization">
                  <SelectValue placeholder="Select a workspace" />
                </SelectTrigger>
                <SelectContent>
                  {organizations.map((organization) => (
                    <SelectItem key={organization.id} value={organization.id}>
                      {organization.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field
              hint="Write “Remote” for distributed roles."
              htmlFor="job-location"
              label="Location"
            >
              <Input
                id="job-location"
                maxLength={160}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Berlin, Germany"
                value={location}
              />
            </Field>

            <Field htmlFor="job-work-mode" label="Work mode">
              <Select
                onValueChange={(value) => setWorkMode(value as WorkMode)}
                value={workMode}
              >
                <SelectTrigger aria-label="Work mode" id="job-work-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WORK_MODES.map((mode) => (
                    <SelectItem key={mode} value={mode}>
                      {WORK_MODE_LABEL[mode]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field htmlFor="job-employment-type" label="Employment type">
              <Select
                onValueChange={(value) =>
                  setEmploymentType(value as EmploymentType)
                }
                value={employmentType}
              >
                <SelectTrigger aria-label="Employment type" id="job-employment-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EMPLOYMENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {EMPLOYMENT_TYPE_LABEL[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field htmlFor="job-experience-level" label="Experience level">
              <Select
                onValueChange={(value) =>
                  setExperienceLevel(value as ExperienceLevel)
                }
                value={experienceLevel}
              >
                <SelectTrigger
                  aria-label="Experience level"
                  id="job-experience-level"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <SelectItem key={level} value={level}>
                      {EXPERIENCE_LEVEL_LABEL[level]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-5">
            <Field
              hint="Describe the mission, responsibilities and team. Line breaks are preserved."
              htmlFor="job-description"
              label="Job description"
            >
              <Textarea
                className="min-h-56"
                id="job-description"
                maxLength={20_000}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What the person will own, the team they will join, and the impact of the role…"
                value={description}
              />
            </Field>

            <Field
              hint="Optional. Concrete must-haves make screening easier."
              htmlFor="job-requirements"
              label="Requirements"
            >
              <Textarea
                className="min-h-36"
                id="job-requirements"
                maxLength={10_000}
                onChange={(event) => setRequirements(event.target.value)}
                placeholder="5+ years building production web applications…"
                value={requirements}
              />
            </Field>

            <Field
              hint="Press Enter to add a skill. These power search and AI matching."
              htmlFor="job-skill-input"
              label="Skills"
            >
              <div className="flex gap-2">
                <Input
                  id="job-skill-input"
                  maxLength={40}
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="TypeScript"
                  value={skillInput}
                />
                <Button onClick={addSkill} type="button" variant="outline">
                  Add
                </Button>
              </div>
              {skills.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <button
                      aria-label={`Remove ${skill}`}
                      className="rounded-full border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:border-destructive/40 hover:text-destructive"
                      key={skill}
                      onClick={() => removeSkill(skill)}
                      type="button"
                    >
                      {skill} ×
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  No skills added yet.
                </p>
              )}
            </Field>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field htmlFor="job-salary-min" label="Minimum salary">
                <Input
                  id="job-salary-min"
                  min={0}
                  onChange={(event) => setSalaryMin(event.target.value)}
                  placeholder="70000"
                  type="number"
                  value={salaryMin}
                />
              </Field>
              <Field htmlFor="job-salary-max" label="Maximum salary">
                <Input
                  id="job-salary-max"
                  min={0}
                  onChange={(event) => setSalaryMax(event.target.value)}
                  placeholder="95000"
                  type="number"
                  value={salaryMax}
                />
              </Field>
              <Field htmlFor="job-salary-currency" label="Currency">
                <Input
                  id="job-salary-currency"
                  maxLength={3}
                  onChange={(event) =>
                    setSalaryCurrency(event.target.value.toUpperCase())
                  }
                  placeholder="USD"
                  value={salaryCurrency}
                />
              </Field>
            </div>

            <Field
              hint="Drafts stay private. Published roles appear on the public job board."
              htmlFor="job-status"
              label="Visibility"
            >
              <Select
                onValueChange={(value) => setStatus(value as JobStatus)}
                value={status}
              >
                <SelectTrigger aria-label="Visibility" id="job-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft — only your team</SelectItem>
                  <SelectItem value="PUBLISHED">
                    Published — public job board
                  </SelectItem>
                  <SelectItem value="CLOSED">
                    Closed — stop accepting interest
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-muted-foreground" />
                <p className="text-sm font-semibold text-foreground">Review</p>
              </div>
              <p className="mt-2 text-lg font-semibold text-foreground">
                {title.trim() || "Untitled role"}
              </p>
              <p className="text-sm text-muted-foreground">
                {location.trim() || "No location"} ·{" "}
                {WORK_MODE_LABEL[workMode]} ·{" "}
                {EMPLOYMENT_TYPE_LABEL[employmentType]} ·{" "}
                {EXPERIENCE_LEVEL_LABEL[experienceLevel]}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">
                  {formatSalary(
                    toNumber(salaryMin),
                    toNumber(salaryMax),
                    salaryCurrency || "USD"
                  )}
                </Badge>
                <Badge variant="outline">{JOB_STATUS_LABEL[status]}</Badge>
                <Badge variant="outline">
                  {skills.length} {skills.length === 1 ? "skill" : "skills"}
                </Badge>
              </div>
            </div>
          </div>
        ) : null}

        {stepError ? (
          <p
            className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {stepError}
          </p>
        ) : null}

        {mutationError ? (
          <p
            className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {mutationError.message}
          </p>
        ) : null}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
          <Button
            disabled={step === 0 || pending}
            onClick={back}
            type="button"
            variant="outline"
          >
            <ArrowLeft />
            Back
          </Button>

          {step < STEPS.length - 1 ? (
            <Button key="continue" onClick={next} type="button">
              Continue
              <ArrowRight />
            </Button>
          ) : (
            <Button key="submit" disabled={pending} type="submit">
              {pending
                ? "Saving…"
                : mode === "create"
                  ? "Create role"
                  : "Save changes"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
