import type { Metadata } from "next";

import { JobRecommendations } from "@/modules/applications/components/job-recommendations";

export const metadata: Metadata = {
  title: "Recommended jobs — Team Sync",
};

export default function RecommendedJobsPage() {
  return <JobRecommendations />;
}
