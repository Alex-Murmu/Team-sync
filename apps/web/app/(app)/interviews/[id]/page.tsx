import type { Metadata } from "next";

import { InterviewDetailView } from "@/modules/interviews/components/interview-detail";

export const metadata: Metadata = {
  title: "Interview — Team Sync",
};

export default async function InterviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InterviewDetailView id={id} />;
}
