import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { fetchPublicJob } from "@/lib/jobs/api";
import { JobDetailView } from "@/modules/jobs/components/job-detail-view";
import { jobExcerpt } from "@/modules/jobs/lib/job";

export const dynamic = "force-dynamic";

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
    title: `${job.title} at ${job.organization.name} — Team Sync`,
    description: jobExcerpt(job.description, 160),
    openGraph: {
      title: `${job.title} at ${job.organization.name}`,
      description: jobExcerpt(job.description, 160),
      type: "website",
    },
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await fetchPublicJob(slug);

  if (!detail) notFound();

  return <JobDetailView job={detail.job} />;
}
