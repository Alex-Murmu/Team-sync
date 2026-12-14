import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { fetchPublicJob } from "@/lib/jobs/api";
import { ApplyForm } from "@/modules/applications/components/apply-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await fetchPublicJob(slug, { countView: false });

  if (!detail) {
    return { title: "Job not found — Team Sync" };
  }

  const { job } = detail;
  return {
    title: `Apply to ${job.title} — Team Sync`,
  };
}

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await fetchPublicJob(slug, { countView: false });

  if (!detail) notFound();

  return <ApplyForm job={detail.job} />;
}
