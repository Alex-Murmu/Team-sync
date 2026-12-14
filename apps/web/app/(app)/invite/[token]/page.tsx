import type { Metadata } from "next";

import { InviteAcceptView } from "@/modules/organizations/components/invite-accept";

export const metadata: Metadata = {
  title: "Invitation — Team Sync",
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InviteAcceptView token={token} />;
}
