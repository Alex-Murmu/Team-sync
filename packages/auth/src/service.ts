import { prisma, type Prisma } from "@team-sync/database";
import type {
  AuthResult,
  LoginInput,
  PublicUser,
  RegisterInput,
} from "@team-sync/types";
import { AppError } from "@team-sync/errors";
import {
  BCRYPT_MAX_PASSWORD_BYTES,
  hashPassword,
  isPasswordTooLong,
  verifyPassword,
} from "./password";
import { createSession } from "./session";
import { signToken } from "./token";

/** Everything a client is allowed to see about a user. Never passwordHash. */
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

// A real bcrypt hash of a throwaway value. Comparing against it when the email
// does not exist keeps login timing roughly constant, so the endpoint cannot be
// used to enumerate accounts.
const DUMMY_PASSWORD_HASH =
  "$2b$10$hXPbQogfv.OZikH77QDU3ejIjcFyjkw/.72gO7ujLZHlHJtuKOg2u";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const { name, email, password } = input;

  if (isPasswordTooLong(password)) {
    throw new AppError(
      "PASSWORD_TOO_LONG",
      `Password must be at most ${BCRYPT_MAX_PASSWORD_BYTES} bytes`
    );
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "EMAIL_TAKEN",
      "An account with this email already exists"
    );
  }

  const passwordHash = await hashPassword(password);

  let user: PublicUser;

  try {
    user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: publicUserSelect,
    });
  } catch (error) {
    // Two concurrent signups for the same email: the unique index wins the
    // race, so translate it instead of leaking a 500.
    if (isUniqueViolation(error)) {
      throw new AppError(
        "EMAIL_TAKEN",
        "An account with this email already exists"
      );
    }

    throw error;
  }

  const token = signToken({ sub: user.id, email: user.email });
  await createSession(user.id, token);

  return { user, token };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const record = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUserSelect, passwordHash: true },
  });

  if (!record) {
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw new AppError("INVALID_CREDENTIALS", "Invalid email or password");
  }

  const valid = await verifyPassword(input.password, record.passwordHash);
  if (!valid) {
    throw new AppError("INVALID_CREDENTIALS", "Invalid email or password");
  }

  const user: PublicUser = {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    avatarUrl: record.avatarUrl,
    createdAt: record.createdAt,
  };

  const token = signToken({ sub: user.id, email: user.email });
  await createSession(user.id, token);

  return { user, token };
}

export async function getPublicUserById(id: string): Promise<PublicUser | null> {
  return prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
}
