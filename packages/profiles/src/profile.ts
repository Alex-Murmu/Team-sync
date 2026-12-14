import { randomUUID } from "node:crypto";
import { AppError } from "@team-sync/errors";
import { prisma, type Prisma } from "@team-sync/database";
import {
  createPresignedUpload,
  objectExists,
  publicUrl,
} from "@team-sync/storage";
import type {
  AvatarCompleteInput,
  AvatarContentType,
  AvatarUploadInput,
  Profile,
  ProfileUpdateInput,
  UserRole,
} from "@team-sync/types";
import { AVATAR_MAX_BYTES } from "@team-sync/validators";

export const profileSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  avatarUrl: true,
  createdAt: true,
  avatarKey: true,
  headline: true,
  bio: true,
  location: true,
  phone: true,
  website: true,
  linkedinUrl: true,
  githubUrl: true,
  desiredRole: true,
  yearsExperience: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

const AVATAR_EXTENSION: Record<AvatarContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function emptyToNull(value: string): string | null {
  return value.trim() === "" ? null : value.trim();
}

export async function getProfile(userId: string): Promise<Profile | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });
}

export async function updateProfile(
  userId: string,
  input: ProfileUpdateInput
): Promise<Profile> {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });

  if (!current) {
    throw new AppError("INVALID_CREDENTIALS", "User no longer exists");
  }

  if (input.email !== current.email) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existing && existing.id !== userId) {
      throw new AppError(
        "EMAIL_TAKEN",
        "An account with this email already exists"
      );
    }
  }

  let role: UserRole | undefined;
  if (input.role && input.role !== current.role) {
    if (current.role === "ADMIN") {
      throw new AppError(
        "ROLE_CHANGE_FORBIDDEN",
        "Administrator roles cannot be changed from the profile page"
      );
    }
    role = input.role;
  }

  try {
    return await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        email: input.email,
        ...(role ? { role } : {}),
        headline: emptyToNull(input.headline),
        bio: emptyToNull(input.bio),
        location: emptyToNull(input.location),
        phone: emptyToNull(input.phone),
        website: emptyToNull(input.website),
        linkedinUrl: emptyToNull(input.linkedinUrl),
        githubUrl: emptyToNull(input.githubUrl),
        desiredRole: emptyToNull(input.desiredRole),
        yearsExperience: input.yearsExperience,
      },
      select: profileSelect,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new AppError(
        "EMAIL_TAKEN",
        "An account with this email already exists"
      );
    }
    throw error;
  }
}

export async function createAvatarUpload(
  userId: string,
  input: AvatarUploadInput
) {
  if (input.size > AVATAR_MAX_BYTES) {
    throw new AppError("AVATAR_INVALID", "Avatar must be at most 2 MB");
  }

  const extension = AVATAR_EXTENSION[input.contentType];
  const key = `avatars/${userId}/${randomUUID()}.${extension}`;
  const upload = await createPresignedUpload({
    key,
    contentType: input.contentType,
    maxBytes: AVATAR_MAX_BYTES,
  });

  return {
    key,
    url: upload.url,
    fields: upload.fields,
    publicUrl: publicUrl(key),
  };
}

export async function confirmAvatar(
  userId: string,
  input: AvatarCompleteInput
): Promise<{ avatarUrl: string }> {
  const prefix = `avatars/${userId}/`;

  if (!input.key.startsWith(prefix) || input.key.includes("..")) {
    throw new AppError("AVATAR_INVALID", "Invalid avatar key");
  }

  if (!(await objectExists(input.key))) {
    throw new AppError("AVATAR_NOT_FOUND", "Upload not found");
  }

  const avatarUrl = publicUrl(input.key);

  await prisma.user.update({
    where: { id: userId },
    data: { avatarKey: input.key, avatarUrl },
  });

  return { avatarUrl };
}
