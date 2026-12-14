import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@team-sync/trpc";

/**
 * Typed hooks generated from the API router. Importing only the *type* keeps
 * server code (Prisma, JWT secrets) out of the browser bundle.
 */
export const trpc = createTRPCReact<AppRouter>();
