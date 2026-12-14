import type { Metadata } from "next";

import { InterviewListView } from "@/modules/interviews/components/interview-list";

export const metadata: Metadata = {
  title: "Mock interviews — Team Sync",
};

export default function InterviewsPage() {
  return <InterviewListView />;
}
