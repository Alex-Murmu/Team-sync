"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { Field } from "./field";

export function OrganizationSettingsPanel({
  organizationId,
  name: initialName,
  slug: initialSlug,
  logoUrl: initialLogoUrl,
  website: initialWebsite,
}: {
  organizationId: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  website: string | null;
}) {
  const utils = trpc.useUtils();
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl ?? "");
  const [website, setWebsite] = useState(initialWebsite ?? "");

  const update = trpc.organization.update.useMutation({
    onSuccess() {
      utils.organization.get.invalidate({ organizationId });
      utils.organization.list.invalidate();
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update.mutate({
      organizationId,
      name: name.trim(),
      slug: slug.trim(),
      logoUrl: logoUrl.trim(),
      website: website.trim(),
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          Workspace settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Update how the workspace appears to your team and on invitation
          emails.
        </p>
      </div>

      <form
        className="grid max-w-2xl gap-4 rounded-xl border border-border bg-card p-6"
        onSubmit={handleSubmit}
      >
        <Field htmlFor="settings-name" label="Workspace name">
          <Input
            id="settings-name"
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </Field>

        <Field
          hint="Lowercase letters, numbers and hyphens."
          htmlFor="settings-slug"
          label="Workspace URL"
        >
          <Input
            id="settings-slug"
            maxLength={60}
            onChange={(event) => setSlug(event.target.value)}
            required
            value={slug}
          />
        </Field>

        <Field hint="Optional square image URL." htmlFor="settings-logo" label="Logo URL">
          <Input
            id="settings-logo"
            maxLength={300}
            onChange={(event) => setLogoUrl(event.target.value)}
            placeholder="https://…"
            value={logoUrl}
          />
        </Field>

        <Field hint="Optional." htmlFor="settings-website" label="Website">
          <Input
            id="settings-website"
            maxLength={300}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="https://acme.com"
            value={website}
          />
        </Field>

        {update.error ? (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            role="alert"
          >
            {update.error.message}
          </p>
        ) : null}

        {update.isSuccess ? (
          <p className="rounded-lg border border-border bg-accent px-4 py-3 text-sm text-accent-foreground">
            Workspace updated.
          </p>
        ) : null}

        <div>
          <Button disabled={update.isPending || name.trim().length < 2}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
