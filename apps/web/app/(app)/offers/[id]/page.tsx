import type { Metadata } from "next";

import { OfferCard } from "@/modules/interviews/components/offer-card";

export const metadata: Metadata = {
  title: "Job offer — Team Sync",
};

export default async function OfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OfferCard offerId={id} />;
}
