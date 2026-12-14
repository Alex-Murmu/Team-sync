import type { Metadata } from "next";

import { InterviewConfigView } from "@/modules/interviews/components/interview-config";

export const metadata: Metadata = {
  title: "New mock interview — Team Sync",
};

export default function NewInterviewPage() {
  return <InterviewConfigView />;
}
