import type { Metadata } from "next";
import { notFound } from "next/navigation";

import type { JsonSerialized, ManagedJob } from "@team-sync/types";
import { fetchPublicJob } from "@/lib/jobs/api";
import { InterviewScheduling } from "@/modules/interviews/components/interview-scheduling";

export const metadata: Metadata = {
  title: "Interview scheduling — Team Sync",
};

export default async function JobSchedulingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await fetchPublicJob(slug, { countView: false });

  if (!detail) notFound();

  return (
    <InterviewScheduling
      job={detail.job as unknown as JsonSerialized<ManagedJob>}
    />
  );
}
