import type { z } from "zod";
import type { echoSchema, idSchema } from "@team-sync/validators";

export type Id = string;

export type JsonPrimitive = string | number | boolean | null;
export type JsonObject = { [key: string]: JsonValue | undefined };
export type JsonArray = JsonValue[];
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;

/** Converts `Date` values to ISO strings for JSON transport without superjson. */
export type JsonSerialized<T> = T extends Date
  ? string
  : T extends (infer Item)[]
    ? JsonSerialized<Item>[]
    : T extends object
      ? { [Key in keyof T]: JsonSerialized<T[Key]> }
      : T;

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface TrpcEnvelope<T> {
  result?: { data?: T };
  error?: { message?: string };
}

export interface HealthResponse {
  status: string;
  service?: string;
  timestamp?: string;
}

export type EchoInput = z.infer<typeof echoSchema>;
export type IdInput = z.infer<typeof idSchema>;

export type AppErrorCode =
  | "EMAIL_TAKEN"
  | "INVALID_CREDENTIALS"
  | "PASSWORD_TOO_LONG"
  | "ROLE_CHANGE_FORBIDDEN"
  | "AVATAR_INVALID"
  | "AVATAR_NOT_FOUND"
  | "NOT_FOUND"
  | "SKILL_EXISTS"
  | "INTERVIEW_STATE"
  | "INTERVIEW_NO_ANSWERS"
  | "FORBIDDEN"
  | "SLUG_TAKEN"
  | "ALREADY_MEMBER"
  | "INVITATION_INVALID"
  | "INVITATION_EXPIRED"
  | "LAST_OWNER"
  | "DEPARTMENT_EXISTS"
  | "CONFLICT"
  | "BAD_REQUEST";

export type ClientAppError = {
  message: string;
  data?: { appCode?: AppErrorCode | string | null } | null;
} | null;

export type FieldErrors = Record<string, string[]>;

export type ThemeId = "obsidian" | "sagepilot" | "cal" | "hybrid";

export interface PresignedUpload {
  url: string;
  fields: Record<string, string>;
  key: string;
}
