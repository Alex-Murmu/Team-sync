import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { findActiveSession, verifyToken } from "@team-sync/auth";
import type { AuthTokenPayload } from "@team-sync/types";
import { prisma } from "@team-sync/database";
import { afterAll, describe, expect, it } from "vitest";
import { createContext, type Context } from "../context";
import { appRouter } from "../index";

type MockResponse = Response & {
  statusCode: number;
  headers: Record<string, string>;
  cookies: Array<{ name: string; value: string }>;
};

function createMockResponse(): MockResponse {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    cookies: [] as Array<{ name: string; value: string }>,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      res.headers[name] = value;
      return res;
    },
    cookie(name: string, value: string) {
      res.cookies.push({ name, value });
      return res;
    },
    clearCookie(name: string) {
      res.cookies.push({ name, value: "" });
      return res;
    },
  };

  return res as unknown as MockResponse;
}

function createMockRequest(headers: Record<string, string> = {}): Request {
  return {
    headers,
    ip: "127.0.0.1",
    socket: { remoteAddress: "127.0.0.1" },
  } as unknown as Request;
}

function contextFor(
  user: AuthTokenPayload | null,
  token: string | null
): Context {
  return {
    req: createMockRequest(),
    res: createMockResponse(),
    token,
    user,
  };
}

const email = `it-${randomUUID()}@example.com`;
const password = "integration-password";

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
});

describe("auth + profile over tRPC", () => {
  it("registers, authenticates, updates the profile and revokes on logout", async () => {
    const res = createMockResponse();
    const caller = appRouter.createCaller({
      req: createMockRequest(),
      res,
      token: null,
      user: null,
    });

    const signup = await caller.auth.signup({
      name: "Integration Tester",
      email,
      password,
    });

    expect(signup.user.email).toBe(email);
    expect(signup.user.role).toBe("CANDIDATE");
    expect(signup.user).not.toHaveProperty("passwordHash");
    expect(res.statusCode).toBe(201);
    expect(res.cookies).toHaveLength(1);
    expect(res.cookies[0]?.name).toBe("token");
    expect(res.headers["Cache-Control"]).toBe("no-store");

    await expect(
      caller.auth.signup({ name: "Integration Tester", email, password })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    await expect(
      caller.auth.login({ email, password: "wrong-password" })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const token = signup.token;
    const payload = verifyToken(token);

    // A cookie-backed context is what the API actually builds per request.
    const cookieContext = await createContext({
      req: createMockRequest({ cookie: `token=${token}` }),
      res,
    } as unknown as Parameters<typeof createContext>[0]);

    expect(cookieContext.user?.sub).toBe(signup.user.id);
    expect(cookieContext.token).toBe(token);

    const authed = appRouter.createCaller(cookieContext);
    const me = await authed.auth.me();
    expect(me.user?.id).toBe(signup.user.id);

    const guest = appRouter.createCaller(await createContext({
      req: createMockRequest(),
      res,
    } as unknown as Parameters<typeof createContext>[0]));
    await expect(guest.auth.me()).resolves.toEqual({ user: null });

    const updated = await authed.profile.update({
      name: "Integration Tester",
      email,
      role: "RECRUITER",
      headline: "Hiring manager",
      bio: "",
      location: "Remote",
      phone: "",
      website: "",
      linkedinUrl: "",
      githubUrl: "",
      desiredRole: "Engineering manager",
      yearsExperience: 6,
    });

    expect(updated.profile.role).toBe("RECRUITER");
    expect(updated.profile.headline).toBe("Hiring manager");
    expect(updated.profile.location).toBe("Remote");
    expect(updated.profile.bio).toBeNull();

    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: signup.user.id },
      select: { role: true, headline: true },
    });
    expect(stored.role).toBe("RECRUITER");
    expect(stored.headline).toBe("Hiring manager");

    // Bearer tokens are supported for native clients and tests.
    const bearerContext = await createContext({
      req: createMockRequest({ authorization: `Bearer ${token}` }),
      res,
    } as unknown as Parameters<typeof createContext>[0]);
    expect(bearerContext.user?.sub).toBe(signup.user.id);

    await authed.auth.logout();
    await expect(findActiveSession(token)).resolves.toBeNull();

    const revokedContext = await createContext({
      req: createMockRequest({ cookie: `token=${token}` }),
      res,
    } as unknown as Parameters<typeof createContext>[0]);

    expect(revokedContext.user).toBeNull();

    const revokedBearerContext = await createContext({
      req: createMockRequest({ authorization: `Bearer ${token}` }),
      res,
    } as unknown as Parameters<typeof createContext>[0]);
    expect(revokedBearerContext.user).toBeNull();
    expect(payload.sub).toBe(signup.user.id);
  });

  it("rejects invalid signup input before touching the database", async () => {
    const caller = appRouter.createCaller(
      contextFor(null, null)
    );

    await expect(
      caller.auth.signup({
        name: "A",
        email: "not-an-email",
        password: "short",
      })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

