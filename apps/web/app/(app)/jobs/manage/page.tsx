import type { Metadata } from "next";

import { ManageJobsView } from "@/modules/jobs/components/manage-jobs-view";

export const metadata: Metadata = {
  title: "Manage jobs — Team Sync",
};

export default function ManageJobsPage() {
  return <ManageJobsView />;
}
