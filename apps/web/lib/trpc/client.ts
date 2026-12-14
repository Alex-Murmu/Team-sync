import { httpBatchLink } from "@trpc/client";
import { trpc } from "./react";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function createTRPCClient() {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: `${API_URL}/trpc`,
        // The session lives in an httpOnly cookie on the API origin, so every
        // request must opt into sending credentials (different port = cross-origin).
        fetch(input, init) {
          return fetch(input, { ...init, credentials: "include" });
        },
      }),
    ],
  });
}
