"use client";

import { useQuery } from "@tanstack/react-query";
import type { HealthResponse } from "@team-sync/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/health`);

  if (!response.ok) {
    throw new Error(`API responded with ${response.status}`);
  }

  return response.json() as Promise<HealthResponse>;
}

export function HealthStatus() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["api-health"],
    queryFn: fetchHealth,
    refetchInterval: 15_000,
  });

  if (isPending) {
    return (
      <span className="text-sm text-muted-foreground">Checking API...</span>
    );
  }

  if (isError) {
    return <span className="text-sm text-red-500">API offline</span>;
  }

  return (
    <span className="text-sm text-green-600">
      API {data.status}
      {data.service ? ` (${data.service})` : ""}
    </span>
  );
}
