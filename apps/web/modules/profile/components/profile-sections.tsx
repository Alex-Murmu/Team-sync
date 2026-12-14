"use client";

import { useState, type FormEvent } from "react";
import type {
  EducationRecord,
  ExperienceRecord,
  FieldErrors,
  JsonSerialized,
  ProjectRecord,
  SkillRecord,
} from "@team-sync/types";
import {
  educationSchema,
  experienceSchema,
  projectSchema,
  skillSchema,
} from "@team-sync/validators";
import {
  Badge,
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { fieldErrorsFrom } from "@/modules/auth/lib/errors";
import { Field } from "./field";

function useInvalidateProfile() {
  const utils = trpc.useUtils();

  return () => {
    utils.profile.completion.invalidate();
    utils.profile.experience.list.invalidate();
    utils.profile.education.list.invalidate();
    utils.profile.skills.list.invalidate();
    utils.profile.projects.list.invalidate();
  };
}

function dateRange(
  start: string | null,
  end: string | null,
  current = false
): string {
  if (!start && !end && !current) return "";
  return `${start || "—"} – ${current ? "Present" : end || "—"}`;
}

function EntryActions({
  onEdit,
  onDelete,
  busy,
}: {
  onEdit: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button disabled={busy} onClick={onEdit} size="sm" variant="ghost">
        Edit
      </Button>
      <Button
        className="text-destructive"
        disabled={busy}
        onClick={onDelete}
        size="sm"
        variant="ghost"
      >
        Delete
      </Button>
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

function FormButtons({
  pending,
  onCancel,
  label,
}: {
  pending: boolean;
  onCancel: () => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Button disabled={pending} size="sm" type="submit">
        {pending ? "Saving…" : label}
      </Button>
      <Button onClick={onCancel} size="sm" type="button" variant="ghost">
        Cancel
      </Button>
    </div>
  );
}

/* ------------------------------- Experience ------------------------------ */

function ExperienceForm({
  entry,
  onDone,
}: {
  entry?: JsonSerialized<ExperienceRecord>;
  onDone: () => void;
}) {
  const invalidate = useInvalidateProfile();
  const [form, setForm] = useState(() => ({
    company: entry?.company ?? "",
    title: entry?.title ?? "",
    location: entry?.location ?? "",
    startDate: entry?.startDate ?? "",
    endDate: entry?.endDate ?? "",
    current: entry?.current ?? false,
    description: entry?.description ?? "",
  }));
  const [errors, setErrors] = useState<FieldErrors>({});

  const create = trpc.profile.experience.create.useMutation();
  const update = trpc.profile.experience.update.useMutation();
  const pending = create.isPending || update.isPending;

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = experienceSchema.safeParse({
      ...form,
      endDate: form.current ? "" : form.endDate,
    });

    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    const onSuccess = () => {
      invalidate();
      onDone();
    };

    if (entry) {
      update.mutate({ ...parsed.data, id: entry.id }, { onSuccess });
    } else {
      create.mutate(parsed.data, { onSuccess });
    }
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
      onSubmit={submit}
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field error={errors.title?.[0]} label="Job title">
          <Input
            placeholder="Senior backend engineer"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
          />
        </Field>
        <Field error={errors.company?.[0]} label="Company">
          <Input
            placeholder="Acme"
            value={form.company}
            onChange={(event) => set("company", event.target.value)}
          />
        </Field>
        <Field error={errors.location?.[0]} label="Location">
          <Input
            placeholder="Remote / Berlin"
            value={form.location}
            onChange={(event) => set("location", event.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field error={errors.startDate?.[0]} label="Start">
            <Input
              placeholder="2022-03"
              value={form.startDate}
              onChange={(event) => set("startDate", event.target.value)}
            />
          </Field>
          <Field error={errors.endDate?.[0]} label="End">
            <Input
              disabled={form.current}
              placeholder="2024-08"
              value={form.endDate}
              onChange={(event) => set("endDate", event.target.value)}
            />
          </Field>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          checked={form.current}
          className="size-4 rounded border-input accent-primary"
          onChange={(event) => set("current", event.target.checked)}
          type="checkbox"
        />
        I currently work here
      </label>

      <Field error={errors.description?.[0]} label="What did you do?">
        <Textarea
          className="min-h-24"
          placeholder="Owned the billing service, cut latency by 40%…"
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
        />
      </Field>

      <FormError message={create.error?.message ?? update.error?.message ?? undefined} />
      <FormButtons
        label={entry ? "Save role" : "Add role"}
        onCancel={onDone}
        pending={pending}
      />
    </form>
  );
}

function ExperienceTab() {
  const invalidate = useInvalidateProfile();
  const list = trpc.profile.experience.list.useQuery();
  const remove = trpc.profile.experience.delete.useMutation();
  const [editing, setEditing] = useState<
    JsonSerialized<ExperienceRecord> | "new" | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDelete(entry: JsonSerialized<ExperienceRecord>) {
    if (!window.confirm(`Delete "${entry.title} at ${entry.company}"?`)) return;

    setBusyId(entry.id);
    try {
      await remove.mutateAsync({ id: entry.id });
      invalidate();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Roles that show up on your profile and applications.
        </p>
        <Button onClick={() => setEditing("new")} size="sm">
          Add role
        </Button>
      </div>

      {editing ? (
        <ExperienceForm
          entry={editing === "new" ? undefined : editing}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {list.isLoading ? (
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
      ) : null}

      {list.data?.experience.length === 0 && !editing ? (
        <EmptyState>No work experience yet. Add your first role.</EmptyState>
      ) : null}

      {list.data?.experience.map((entry) => (
        <div
          className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border p-4"
          key={entry.id}
        >
          <div className="min-w-0">
            <p className="font-medium text-foreground">
              {entry.title} · {entry.company}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[dateRange(entry.startDate, entry.endDate, entry.current), entry.location]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {entry.description ? (
              <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                {entry.description}
              </p>
            ) : null}
          </div>
          <EntryActions
            busy={busyId === entry.id}
            onDelete={() => void handleDelete(entry)}
            onEdit={() => setEditing(entry)}
          />
        </div>
      ))}
    </div>
  );
}

/* -------------------------------- Education ------------------------------ */

function EducationForm({
  entry,
  onDone,
}: {
  entry?: JsonSerialized<EducationRecord>;
  onDone: () => void;
}) {
  const invalidate = useInvalidateProfile();
  const [form, setForm] = useState(() => ({
    institution: entry?.institution ?? "",
    degree: entry?.degree ?? "",
    fieldOfStudy: entry?.fieldOfStudy ?? "",
    startDate: entry?.startDate ?? "",
    endDate: entry?.endDate ?? "",
    grade: entry?.grade ?? "",
    description: entry?.description ?? "",
  }));
  const [errors, setErrors] = useState<FieldErrors>({});

  const create = trpc.profile.education.create.useMutation();
  const update = trpc.profile.education.update.useMutation();
  const pending = create.isPending || update.isPending;

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = educationSchema.safeParse(form);

    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    const onSuccess = () => {
      invalidate();
      onDone();
    };

    if (entry) {
      update.mutate({ ...parsed.data, id: entry.id }, { onSuccess });
    } else {
      create.mutate(parsed.data, { onSuccess });
    }
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
      onSubmit={submit}
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field error={errors.institution?.[0]} label="Institution">
          <Input
            placeholder="Technical University of Berlin"
            value={form.institution}
            onChange={(event) => set("institution", event.target.value)}
          />
        </Field>
        <Field error={errors.degree?.[0]} label="Degree">
          <Input
            placeholder="BSc Computer Science"
            value={form.degree}
            onChange={(event) => set("degree", event.target.value)}
          />
        </Field>
        <Field error={errors.fieldOfStudy?.[0]} label="Field of study">
          <Input
            placeholder="Computer science"
            value={form.fieldOfStudy}
            onChange={(event) => set("fieldOfStudy", event.target.value)}
          />
        </Field>
        <Field error={errors.grade?.[0]} label="Grade (optional)">
          <Input
            placeholder="1.3 / GPA 3.8"
            value={form.grade}
            onChange={(event) => set("grade", event.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field error={errors.startDate?.[0]} label="Start">
            <Input
              placeholder="2016-10"
              value={form.startDate}
              onChange={(event) => set("startDate", event.target.value)}
            />
          </Field>
          <Field error={errors.endDate?.[0]} label="End">
            <Input
              placeholder="2020-07"
              value={form.endDate}
              onChange={(event) => set("endDate", event.target.value)}
            />
          </Field>
        </div>
      </div>

      <Field error={errors.description?.[0]} label="Notes (optional)">
        <Textarea
          className="min-h-20"
          placeholder="Thesis, relevant coursework, honours…"
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
        />
      </Field>

      <FormError message={create.error?.message ?? update.error?.message ?? undefined} />
      <FormButtons
        label={entry ? "Save education" : "Add education"}
        onCancel={onDone}
        pending={pending}
      />
    </form>
  );
}

function EducationTab() {
  const invalidate = useInvalidateProfile();
  const list = trpc.profile.education.list.useQuery();
  const remove = trpc.profile.education.delete.useMutation();
  const [editing, setEditing] = useState<
    JsonSerialized<EducationRecord> | "new" | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDelete(entry: JsonSerialized<EducationRecord>) {
    if (!window.confirm(`Delete "${entry.degree}" at ${entry.institution}?`)) {
      return;
    }

    setBusyId(entry.id);
    try {
      await remove.mutateAsync({ id: entry.id });
      invalidate();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Degrees, bootcamps and formal training.
        </p>
        <Button onClick={() => setEditing("new")} size="sm">
          Add education
        </Button>
      </div>

      {editing ? (
        <EducationForm
          entry={editing === "new" ? undefined : editing}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {list.isLoading ? (
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
      ) : null}

      {list.data?.educations.length === 0 && !editing ? (
        <EmptyState>No education added yet.</EmptyState>
      ) : null}

      {list.data?.educations.map((entry) => (
        <div
          className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border p-4"
          key={entry.id}
        >
          <div className="min-w-0">
            <p className="font-medium text-foreground">
              {entry.degree} · {entry.institution}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {[
                dateRange(entry.startDate, entry.endDate),
                entry.fieldOfStudy,
                entry.grade,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {entry.description ? (
              <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                {entry.description}
              </p>
            ) : null}
          </div>
          <EntryActions
            busy={busyId === entry.id}
            onDelete={() => void handleDelete(entry)}
            onEdit={() => setEditing(entry)}
          />
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Skills -------------------------------- */

const SKILL_LEVELS = {
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
} as const;

function SkillForm({
  entry,
  onDone,
}: {
  entry?: JsonSerialized<SkillRecord>;
  onDone: () => void;
}) {
  const invalidate = useInvalidateProfile();
  const [form, setForm] = useState(() => ({
    name: entry?.name ?? "",
    level: String(entry?.level ?? 3),
    yearsExperience:
      entry?.yearsExperience === null || entry?.yearsExperience === undefined
        ? ""
        : String(entry.yearsExperience),
  }));
  const [errors, setErrors] = useState<FieldErrors>({});

  const create = trpc.profile.skills.create.useMutation();
  const update = trpc.profile.skills.update.useMutation();
  const pending = create.isPending || update.isPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const years =
      form.yearsExperience.trim() === "" ? null : Number(form.yearsExperience);

    const parsed = skillSchema.safeParse({
      name: form.name,
      level: Number(form.level),
      yearsExperience: Number.isNaN(years) ? null : years,
    });

    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    const onSuccess = () => {
      invalidate();
      onDone();
    };

    if (entry) {
      update.mutate({ ...parsed.data, id: entry.id }, { onSuccess });
    } else {
      create.mutate(parsed.data, { onSuccess });
    }
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
      onSubmit={submit}
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field error={errors.name?.[0]} label="Skill">
          <Input
            placeholder="TypeScript"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
          />
        </Field>
        <Field label="Level">
          <Select
            value={form.level}
            onValueChange={(value) =>
              setForm((current) => ({ ...current, level: value }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SKILL_LEVELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field error={errors.yearsExperience?.[0]} label="Years (optional)">
          <Input
            inputMode="decimal"
            min={0}
            placeholder="4"
            type="number"
            value={form.yearsExperience}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                yearsExperience: event.target.value,
              }))
            }
          />
        </Field>
      </div>

      <FormError message={create.error?.message ?? update.error?.message ?? undefined} />
      <FormButtons
        label={entry ? "Save skill" : "Add skill"}
        onCancel={onDone}
        pending={pending}
      />
    </form>
  );
}

function SkillsTab() {
  const invalidate = useInvalidateProfile();
  const list = trpc.profile.skills.list.useQuery();
  const remove = trpc.profile.skills.delete.useMutation();
  const [editing, setEditing] = useState<
    JsonSerialized<SkillRecord> | "new" | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDelete(entry: JsonSerialized<SkillRecord>) {
    if (!window.confirm(`Remove "${entry.name}" from your skills?`)) return;

    setBusyId(entry.id);
    try {
      await remove.mutateAsync({ id: entry.id });
      invalidate();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Tag the tools you actually use. At least three unlock better matches.
        </p>
        <Button onClick={() => setEditing("new")} size="sm">
          Add skill
        </Button>
      </div>

      {editing ? (
        <SkillForm
          entry={editing === "new" ? undefined : editing}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {list.isLoading ? (
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      ) : null}

      {list.data?.skills.length === 0 && !editing ? (
        <EmptyState>No skills yet. Add the ones you would defend in an interview.</EmptyState>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {list.data?.skills.map((entry) => (
          <div
            className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-3 pr-1"
            key={entry.id}
          >
            <span className="text-sm font-medium text-foreground">
              {entry.name}
            </span>
            <Badge variant="secondary">
              {SKILL_LEVELS[entry.level as keyof typeof SKILL_LEVELS] ?? "Intermediate"}
            </Badge>
            {entry.yearsExperience !== null ? (
              <span className="text-xs text-muted-foreground">
                {entry.yearsExperience}y
              </span>
            ) : null}
            <Button
              className="h-7 px-2"
              disabled={busyId === entry.id}
              onClick={() => setEditing(entry)}
              size="sm"
              variant="ghost"
            >
              Edit
            </Button>
            <Button
              aria-label={`Remove ${entry.name}`}
              className="h-7 px-2 text-muted-foreground"
              disabled={busyId === entry.id}
              onClick={() => void handleDelete(entry)}
              size="sm"
              variant="ghost"
            >
              ×
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------- Projects ------------------------------- */

function ProjectForm({
  entry,
  onDone,
}: {
  entry?: JsonSerialized<ProjectRecord>;
  onDone: () => void;
}) {
  const invalidate = useInvalidateProfile();
  const [form, setForm] = useState(() => ({
    title: entry?.title ?? "",
    description: entry?.description ?? "",
    techStack: entry?.techStack.join(", ") ?? "",
    repoUrl: entry?.repoUrl ?? "",
    liveUrl: entry?.liveUrl ?? "",
  }));
  const [errors, setErrors] = useState<FieldErrors>({});

  const create = trpc.profile.projects.create.useMutation();
  const update = trpc.profile.projects.update.useMutation();
  const pending = create.isPending || update.isPending;

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const techStack = [
      ...new Set(
        form.techStack
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      ),
    ];

    const parsed = projectSchema.safeParse({
      ...form,
      techStack,
    });

    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    const onSuccess = () => {
      invalidate();
      onDone();
    };

    if (entry) {
      update.mutate({ ...parsed.data, id: entry.id }, { onSuccess });
    } else {
      create.mutate(parsed.data, { onSuccess });
    }
  }

  return (
    <form
      className="space-y-4 rounded-lg border border-border bg-muted/30 p-4"
      onSubmit={submit}
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field error={errors.title?.[0]} label="Project title">
          <Input
            placeholder="Realtime hiring dashboard"
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
          />
        </Field>
        <Field
          error={errors.techStack?.[0]}
          hint="Comma separated"
          label="Tech stack"
        >
          <Input
            placeholder="Next.js, tRPC, Postgres"
            value={form.techStack}
            onChange={(event) => set("techStack", event.target.value)}
          />
        </Field>
        <Field error={errors.repoUrl?.[0]} label="Repository URL">
          <Input
            placeholder="https://github.com/…"
            value={form.repoUrl}
            onChange={(event) => set("repoUrl", event.target.value)}
          />
        </Field>
        <Field error={errors.liveUrl?.[0]} label="Live URL">
          <Input
            placeholder="https://…"
            value={form.liveUrl}
            onChange={(event) => set("liveUrl", event.target.value)}
          />
        </Field>
      </div>

      <Field error={errors.description?.[0]} label="Description">
        <Textarea
          className="min-h-24"
          placeholder="What it does, the interesting problem, and what you owned."
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
        />
      </Field>

      <FormError message={create.error?.message ?? update.error?.message ?? undefined} />
      <FormButtons
        label={entry ? "Save project" : "Add project"}
        onCancel={onDone}
        pending={pending}
      />
    </form>
  );
}

function ProjectsTab() {
  const invalidate = useInvalidateProfile();
  const list = trpc.profile.projects.list.useQuery();
  const remove = trpc.profile.projects.delete.useMutation();
  const [editing, setEditing] = useState<
    JsonSerialized<ProjectRecord> | "new" | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDelete(entry: JsonSerialized<ProjectRecord>) {
    if (!window.confirm(`Delete "${entry.title}"?`)) return;

    setBusyId(entry.id);
    try {
      await remove.mutateAsync({ id: entry.id });
      invalidate();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Portfolio work that proves the skills on your profile.
        </p>
        <Button onClick={() => setEditing("new")} size="sm">
          Add project
        </Button>
      </div>

      {editing ? (
        <ProjectForm
          entry={editing === "new" ? undefined : editing}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {list.isLoading ? (
        <div className="h-20 animate-pulse rounded-lg bg-muted" />
      ) : null}

      {list.data?.projects.length === 0 && !editing ? (
        <EmptyState>No projects yet. Add one you are proud of.</EmptyState>
      ) : null}

      {list.data?.projects.map((entry) => (
        <div
          className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border p-4"
          key={entry.id}
        >
          <div className="min-w-0">
            <p className="font-medium text-foreground">{entry.title}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {entry.techStack.map((tech) => (
                <Badge key={tech} variant="outline">
                  {tech}
                </Badge>
              ))}
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
              {entry.description}
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              {entry.repoUrl ? (
                <a
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                  href={entry.repoUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Repository
                </a>
              ) : null}
              {entry.liveUrl ? (
                <a
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                  href={entry.liveUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  Live demo
                </a>
              ) : null}
            </div>
          </div>
          <EntryActions
            busy={busyId === entry.id}
            onDelete={() => void handleDelete(entry)}
            onEdit={() => setEditing(entry)}
          />
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Shell --------------------------------- */

export function ProfileSections() {
  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <h2 className="font-semibold text-foreground">Experience & skills</h2>
      <p className="text-sm text-muted-foreground">
        The details recruiters and the AI interviewer use to understand you.
      </p>

      <Tabs className="mt-4" defaultValue="experience">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="experience">Experience</TabsTrigger>
          <TabsTrigger value="education">Education</TabsTrigger>
          <TabsTrigger value="skills">Skills</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
        </TabsList>

        <TabsContent className="pt-4" value="experience">
          <ExperienceTab />
        </TabsContent>
        <TabsContent className="pt-4" value="education">
          <EducationTab />
        </TabsContent>
        <TabsContent className="pt-4" value="skills">
          <SkillsTab />
        </TabsContent>
        <TabsContent className="pt-4" value="projects">
          <ProjectsTab />
        </TabsContent>
      </Tabs>
    </section>
  );
}
