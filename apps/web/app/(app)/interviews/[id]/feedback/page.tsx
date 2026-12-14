import type { Metadata } from "next";

import { InterviewFeedbackForm } from "@/modules/interviews/components/interview-feedback";

export const metadata: Metadata = {
  title: "Interview feedback — Team Sync",
};

export default async function InterviewFeedbackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <InterviewFeedbackForm sessionId={id} />;
}
