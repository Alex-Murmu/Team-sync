import type { Metadata } from "next";

import { HiringDecision } from "@/modules/interviews/components/hiring-decision";
import { trpc } from "@/lib/trpc/react";

export const metadata: Metadata = {
  title: "Hiring decision — Team Sync",
};

export default async function ApplicationDecisionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const application = trpc.application.get.useQuery({ applicationId: id });

  if (application.isLoading) {
    return (
      <div className="p-6">
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (application.error || !application.data) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {application.error?.message ?? "Application not found"}
      </div>
    );
  }

  return <HiringDecision application={application.data.application} />;
}
