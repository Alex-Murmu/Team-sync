import type { Metadata } from "next";

import { TeamSyncDashboard } from "@/modules/dashboard/components/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard · Team Sync",
};

export default function DashboardPage() {
  return <TeamSyncDashboard />;
}
