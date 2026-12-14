import { compare, hash } from "bcryptjs";

const SALT_ROUNDS = 10;

/**
 * bcrypt only considers the first 72 bytes of a password and silently
 * truncates the rest, so two different long passwords can authenticate as the
 * same one. Reject them instead.
 */
export const BCRYPT_MAX_PASSWORD_BYTES = 72;

export function isPasswordTooLong(password: string): boolean {
  return Buffer.byteLength(password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES;
}

export async function hashPassword(password: string): Promise<string> {
  return hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return compare(password, passwordHash);
}
