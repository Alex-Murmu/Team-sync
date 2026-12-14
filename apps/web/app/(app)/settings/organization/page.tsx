import type { Metadata } from "next";

import { OrganizationView } from "@/modules/organizations/components/organization-view";

export const metadata: Metadata = {
  title: "Workspace — Team Sync",
};

export default function OrganizationSettingsPage() {
  return <OrganizationView />;
}
