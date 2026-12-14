import type { Metadata } from "next";

import { MyApplications } from "@/modules/applications/components/my-applications";

export const metadata: Metadata = {
  title: "My applications — Team Sync",
};

export default function ApplicationsPage() {
  return <MyApplications />;
}
