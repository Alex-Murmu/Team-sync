"use client";

import { ProfileCompletion } from "./profile-completion";
import { ProfileForm } from "./profile-form";
import { ProfileSections } from "./profile-sections";
import { ResumeSection } from "./resume-section";
import { trpc } from "@/lib/trpc/react";

export function ProfileSettings() {
  const { data, isLoading, error } = trpc.profile.get.useQuery();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error?.message ?? "Could not load your profile."}
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <ProfileForm key={data.profile.id} profile={data.profile} />
      <ProfileCompletion />
      <ResumeSection />
      <ProfileSections />
    </div>
  );
}
