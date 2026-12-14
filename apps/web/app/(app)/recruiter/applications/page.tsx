import type { Metadata } from "next";

import { RecruiterApplications } from "@/modules/applications/components/recruiter-applications";

export const metadata: Metadata = {
  title: "Applications — Team Sync",
};

export default function RecruiterApplicationsPage() {
  return <RecruiterApplications />;
}
