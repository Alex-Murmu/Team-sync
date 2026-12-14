import type { Metadata } from "next";

import { ConversationList } from "@/modules/notifications/components/conversation-list";

export const metadata: Metadata = {
  title: "Messages — Team Sync",
};

export default function MessagesPage() {
  return <ConversationList />;
}
