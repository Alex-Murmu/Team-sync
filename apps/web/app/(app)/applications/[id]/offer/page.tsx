import type { Metadata } from "next";

import { OfferCreateForm } from "@/modules/interviews/components/offer-create";

export const metadata: Metadata = {
  title: "Create offer — Team Sync",
};

export default async function ApplicationOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OfferCreateForm applicationId={id} />;
}
