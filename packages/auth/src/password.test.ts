import { describe, expect, it } from "vitest";
import {
  BCRYPT_MAX_PASSWORD_BYTES,
  hashPassword,
  isPasswordTooLong,
  verifyPassword,
} from "./password";

describe("password hashing", () => {
  it("hashes a password and verifies it", async () => {
    const hash = await hashPassword("correct-horse-battery");

    expect(hash).not.toContain("correct-horse-battery");
    await expect(
      verifyPassword("correct-horse-battery", hash)
    ).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("rejects passwords beyond bcrypt's 72-byte limit", () => {
    expect(isPasswordTooLong("a".repeat(BCRYPT_MAX_PASSWORD_BYTES))).toBe(false);
    expect(isPasswordTooLong("a".repeat(BCRYPT_MAX_PASSWORD_BYTES + 1))).toBe(
      true
    );
    // Multi-byte characters count as bytes, not characters.
    expect(isPasswordTooLong("é".repeat(40))).toBe(true);
  });
});
