import type { Metadata } from "next";

import { ProfileSettings } from "@/modules/profile/components/profile-settings";

export const metadata: Metadata = {
  title: "Profile settings · Team Sync",
};

export default function ProfileSettingsPage() {
  return <ProfileSettings />;
}
