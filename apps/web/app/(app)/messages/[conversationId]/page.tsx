import type { Metadata } from "next";

import { ConversationDetail } from "@/modules/notifications/components/conversation-detail";

export const metadata: Metadata = {
  title: "Conversation — Team Sync",
};

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return <ConversationDetail conversationId={conversationId} />;
}
