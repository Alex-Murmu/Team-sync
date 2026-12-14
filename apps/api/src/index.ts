import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import { appRouter, createContext } from "@team-sync/trpc";
import * as trpcExpress from "@trpc/server/adapters/express";
import { env } from "@team-sync/config";
import { healthCheck as databaseHealthCheck } from "@team-sync/database";

const app = express();

app.disable("x-powered-by");

app.use(
  cors({
    origin:
      env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
    // Required so browsers accept the httpOnly session cookie from the web app.
    credentials: true,
  })
);
app.use(express.json());


app.get("/health/database", async (_req, res) => {
  const result = await databaseHealthCheck();
  res.status(result.ok ? 200 : 503).json(result);
});

app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

// Never leak stack traces to clients. Malformed JSON is a client error;
// everything else is logged and reported as a generic 500.
app.use(
  (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    const isBodyParseError =
      typeof error === "object" &&
      error !== null &&
      "type" in error &&
      (error as { type?: unknown }).type === "entity.parse.failed";

    if (isBodyParseError) {
      res.status(400).json({
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON",
        },
      });
      return;
    }

    console.error("[api] unhandled error:", error);
    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong",
      },
    });
  }
);

app.listen(env.PORT, () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});

export { app };
