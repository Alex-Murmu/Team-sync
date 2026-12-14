import type { Metadata } from "next";

import { JobCreateView } from "@/modules/jobs/components/job-create-view";

export const metadata: Metadata = {
  title: "Create a job — Team Sync",
};

export default function NewJobPage() {
  return <JobCreateView />;
}
