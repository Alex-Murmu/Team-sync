"use client";

import { trpc } from "@/lib/trpc/react";

/**
 * Single source of truth for "who is logged in" in the browser. Authorization
 * itself is enforced by tRPC's protectedProcedure, never by this hook.
 */
export function useSession() {
  const query = trpc.auth.me.useQuery(undefined, {
    retry: false,
    staleTime: 30_000,
  });

  return {
    user: query.data?.user ?? null,
    isLoading: query.isLoading,
    isAuthenticated: Boolean(query.data?.user),
    error: query.error,
  };
}
