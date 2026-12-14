"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { slugify } from "../lib/organization";
import { Field } from "./field";

export function CreateOrganizationForm({ onCreated }: { onCreated?: () => void }) {
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [logoUrl, setLogoUrl] = useState("");
  const [website, setWebsite] = useState("");

  const create = trpc.organization.create.useMutation({
    onSuccess() {
      utils.organization.list.invalidate();
      onCreated?.();
    },
  });

  function handleName(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate({
      name: name.trim(),
      slug: slug.trim() || undefined,
      logoUrl: logoUrl.trim(),
      website: website.trim(),
    });
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <div className="max-w-xl space-y-1">
        <h2 className="text-lg font-semibold text-foreground">
          Create your workspace
        </h2>
        <p className="text-sm text-muted-foreground">
          A workspace holds your team, departments, invitations and hiring
          pipelines. You become its owner automatically.
        </p>
      </div>

      <form className="mt-6 grid max-w-xl gap-4" onSubmit={handleSubmit}>
        <Field htmlFor="organization-name" label="Workspace name">
          <Input
            id="organization-name"
            maxLength={80}
            onChange={(event) => handleName(event.target.value)}
            placeholder="Acme Talent"
            required
            value={name}
          />
        </Field>

        <Field
          hint="Lowercase letters, numbers and hyphens. Generated from the name when left empty."
          htmlFor="organization-slug"
          label="Workspace URL"
        >
          <Input
            id="organization-slug"
            maxLength={60}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value);
            }}
            placeholder="acme-talent"
            value={slug}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            hint="Optional square image URL."
            htmlFor="organization-logo"
            label="Logo URL"
          >
            <Input
              id="organization-logo"
              maxLength={300}
              onChange={(event) => setLogoUrl(event.target.value)}
              placeholder="https://…"
              value={logoUrl}
            />
          </Field>

          <Field
            hint="Optional."
            htmlFor="organization-website"
            label="Website"
          >
            <Input
              id="organization-website"
              maxLength={300}
              onChange={(event) => setWebsite(event.target.value)}
              placeholder="https://acme.com"
              value={website}
            />
          </Field>
        </div>

        {create.error ? (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {create.error.message}
          </p>
        ) : null}

        <div>
          <Button disabled={create.isPending || name.trim().length < 2}>
            {create.isPending ? "Creating…" : "Create workspace"}
          </Button>
        </div>
      </form>
    </section>
  );
}
