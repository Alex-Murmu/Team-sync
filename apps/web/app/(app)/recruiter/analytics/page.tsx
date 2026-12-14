import type { Metadata } from "next";

import { RecruiterAnalytics } from "@/modules/applications/components/recruiter-analytics";

export const metadata: Metadata = {
  title: "Hiring analytics — Team Sync",
};

export default function AnalyticsPage() {
  return <RecruiterAnalytics />;
}
