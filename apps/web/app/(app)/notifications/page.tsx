import type { Metadata } from "next";

import { NotificationsList } from "@/modules/notifications/components/notifications-list";

export const metadata: Metadata = {
  title: "Notifications — Team Sync",
};

export default function NotificationsPage() {
  return <NotificationsList />;
}
