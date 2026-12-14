import type { Metadata } from "next";

import BookInterviewPage from "@/modules/interviews/components/book-interview";

export const metadata: Metadata = {
  title: "Book an interview — Team Sync",
};

export default function BookInterviewPageWrapper() {
  return <BookInterviewPage />;
}
