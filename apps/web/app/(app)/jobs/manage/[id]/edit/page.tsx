import type { Metadata } from "next";

import { JobEditView } from "@/modules/jobs/components/job-edit-view";

export const metadata: Metadata = {
  title: "Edit job — Team Sync",
};

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JobEditView jobId={id} />;
}
