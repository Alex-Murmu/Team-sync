"use client";

import { useRef, useState, type FormEvent } from "react";
import type { JsonSerialized, Profile, ProfileUpdateInput } from "@team-sync/types";
import {
  AVATAR_MAX_BYTES,
  avatarContentTypeSchema,
  profileUpdateSchema,
} from "@team-sync/validators";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { fieldErrorsFrom } from "@/modules/auth/lib/errors";
import { Field } from "./field";

type FormState = {
  name: string;
  email: string;
  role: "CANDIDATE" | "RECRUITER";
  headline: string;
  bio: string;
  location: string;
  phone: string;
  website: string;
  linkedinUrl: string;
  githubUrl: string;
  desiredRole: string;
  yearsExperience: string;
};

function initialState(profile: JsonSerialized<Profile>): FormState {
  return {
    name: profile.name,
    email: profile.email,
    role: profile.role === "RECRUITER" ? "RECRUITER" : "CANDIDATE",
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    location: profile.location ?? "",
    phone: profile.phone ?? "",
    website: profile.website ?? "",
    linkedinUrl: profile.linkedinUrl ?? "",
    githubUrl: profile.githubUrl ?? "",
    desiredRole: profile.desiredRole ?? "",
    yearsExperience:
      profile.yearsExperience === null ? "" : String(profile.yearsExperience),
  };
}

export function ProfileForm({
  profile,
}: {
  profile: JsonSerialized<Profile>;
}) {
  const utils = trpc.useUtils();
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() => initialState(profile));
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const update = trpc.profile.update.useMutation({
    onSuccess() {
      setSaved(true);
      setErrors({});
      utils.profile.get.invalidate();
      utils.auth.me.invalidate();
    },
  });

  const createAvatarUpload = trpc.profile.createAvatarUpload.useMutation();
  const confirmAvatar = trpc.profile.confirmAvatar.useMutation();
  const uploading = createAvatarUpload.isPending || confirmAvatar.isPending;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setSaved(false);
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleAvatar(file: File | undefined) {
    if (!file) return;

    setAvatarError(null);

    const contentType = avatarContentTypeSchema.safeParse(file.type);
    if (!contentType.success) {
      setAvatarError("Use a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarError("Image must be at most 2 MB.");
      return;
    }

    try {
      const upload = await createAvatarUpload.mutateAsync({
        contentType: contentType.data,
        size: file.size,
      });

      const body = new FormData();
      for (const [key, value] of Object.entries(upload.fields)) {
        body.append(key, value);
      }
      body.append("file", file);

      const response = await fetch(upload.url, { method: "POST", body });
      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const result = await confirmAvatar.mutateAsync({ key: upload.key });
      setAvatarUrl(result.avatarUrl);
      utils.profile.get.invalidate();
      utils.auth.me.invalidate();
    } catch (error) {
      setAvatarError(
        error instanceof Error ? error.message : "Avatar upload failed."
      );
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);

    const years =
      form.yearsExperience.trim() === ""
        ? null
        : Number(form.yearsExperience);

    const parsed = profileUpdateSchema.safeParse({
      ...form,
      yearsExperience: Number.isNaN(years) ? undefined : years,
    });

    if (!parsed.success) {
      setErrors(fieldErrorsFrom(parsed.error));
      return;
    }

    update.mutate(parsed.data as ProfileUpdateInput);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Profile settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          This information appears on your profile and in applications.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="font-semibold text-foreground">Avatar</h2>
        <p className="text-sm text-muted-foreground">
          Square image, up to 2 MB. JPG, PNG or WebP.
        </p>

        <div className="mt-4 flex items-center gap-4">
          <div className="flex size-16 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-lg font-semibold text-muted-foreground">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                alt="Your avatar"
                className="size-full object-cover"
                src={avatarUrl}
              />
            ) : (
              profile.name.charAt(0).toUpperCase()
            )}
          </div>

          <input
            ref={fileInput}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => void handleAvatar(event.target.files?.[0])}
            type="file"
          />
          <Button
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
            type="button"
            variant="outline"
          >
            {uploading ? "Uploading…" : "Change avatar"}
          </Button>
        </div>

        {avatarError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {avatarError}
          </p>
        ) : null}
      </section>

      <form className="space-y-6" onSubmit={handleSubmit} noValidate>
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground">Basics</h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.name?.[0]}>
              <Input
                value={form.name}
                onChange={(event) => set("name", event.target.value)}
              />
            </Field>

            <Field label="Email" error={errors.email?.[0]}>
              <Input
                type="email"
                value={form.email}
                onChange={(event) => set("email", event.target.value)}
              />
            </Field>

            <Field
              label="I am a…"
              error={errors.role?.[0]}
              hint={
                profile.role === "ADMIN"
                  ? "Administrator roles are managed by the platform."
                  : undefined
              }
            >
              <Select
                disabled={profile.role === "ADMIN"}
                value={form.role}
                onValueChange={(value) =>
                  set("role", value as FormState["role"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CANDIDATE">Candidate</SelectItem>
                  <SelectItem value="RECRUITER">Recruiter</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Headline" error={errors.headline?.[0]}>
              <Input
                placeholder="Senior frontend engineer"
                value={form.headline}
                onChange={(event) => set("headline", event.target.value)}
              />
            </Field>

            <Field label="Location" error={errors.location?.[0]}>
              <Input
                placeholder="Berlin, Germany"
                value={form.location}
                onChange={(event) => set("location", event.target.value)}
              />
            </Field>

            <Field label="Phone" error={errors.phone?.[0]}>
              <Input
                placeholder="+49 …"
                value={form.phone}
                onChange={(event) => set("phone", event.target.value)}
              />
            </Field>
          </div>

          <div className="mt-4">
            <Field label="Bio" error={errors.bio?.[0]}>
              <Textarea
                className="min-h-24"
                placeholder="A short introduction…"
                value={form.bio}
                onChange={(event) => set("bio", event.target.value)}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground">Career</h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Desired role"
              error={errors.desiredRole?.[0]}
            >
              <Input
                placeholder="Backend engineer"
                value={form.desiredRole}
                onChange={(event) => set("desiredRole", event.target.value)}
              />
            </Field>

            <Field
              label="Years of experience"
              error={errors.yearsExperience?.[0]}
            >
              <Input
                inputMode="numeric"
                max={60}
                min={0}
                type="number"
                value={form.yearsExperience}
                onChange={(event) =>
                  set("yearsExperience", event.target.value)
                }
              />
            </Field>

            <Field label="Website" error={errors.website?.[0]}>
              <Input
                placeholder="https://…"
                value={form.website}
                onChange={(event) => set("website", event.target.value)}
              />
            </Field>

            <Field label="LinkedIn" error={errors.linkedinUrl?.[0]}>
              <Input
                placeholder="https://linkedin.com/in/…"
                value={form.linkedinUrl}
                onChange={(event) => set("linkedinUrl", event.target.value)}
              />
            </Field>

            <Field label="GitHub" error={errors.githubUrl?.[0]}>
              <Input
                placeholder="https://github.com/…"
                value={form.githubUrl}
                onChange={(event) => set("githubUrl", event.target.value)}
              />
            </Field>
          </div>
        </section>

        <div className="flex items-center gap-3">
          <Button disabled={update.isPending} size="lg" type="submit">
            {update.isPending ? "Saving…" : "Save profile"}
          </Button>
          {saved ? (
            <span className="text-sm text-brand-highlight">Profile saved.</span>
          ) : null}
          {update.error ? (
            <span className="text-sm text-destructive" role="alert">
              {update.error.message}
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
