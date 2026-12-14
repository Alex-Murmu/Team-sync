import { describe, expect, it } from "vitest";
import { hashToken, signToken, verifyToken } from "./token";

describe("auth tokens", () => {
  it("signs and verifies a token with a unique jti", () => {
    const first = signToken({ sub: "user-1", email: "user@example.com" });
    const second = signToken({ sub: "user-1", email: "user@example.com" });

    const payload = verifyToken(first);
    expect(payload.sub).toBe("user-1");
    expect(payload.email).toBe("user@example.com");
    expect(payload.jti).toMatch(/^[0-9a-f-]{36}$/);
    expect(first).not.toBe(second);
  });

  it("rejects a tampered token", () => {
    const token = signToken({ sub: "user-1", email: "user@example.com" });
    const [header, body, signature] = token.split(".");

    expect(() =>
      verifyToken(`${header}.${body}.${signature?.slice(0, -2)}xx`)
    ).toThrow();
  });

  it("stores only a deterministic digest of the token", () => {
    const token = signToken({ sub: "user-1", email: "user@example.com" });

    expect(hashToken(token)).toHaveLength(64);
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toBe(token);
    expect(hashToken(token)).not.toBe(hashToken(`${token}x`));
  });
});
