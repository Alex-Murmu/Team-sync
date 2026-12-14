import type { ZodError } from "zod";
import type { ClientAppError, FieldErrors } from "@team-sync/types";

export function fieldErrorsFrom(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};

  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (errors[key] ??= []).push(issue.message);
  }

  return errors;
}

export function formErrorMessage(error: ClientAppError): string | null {
  if (!error) return null;

  switch (error.data?.appCode) {
    case "EMAIL_TAKEN":
      return "That email is already registered. Try signing in instead.";
    case "INVALID_CREDENTIALS":
      return "Incorrect email or password.";
    case "TOO_MANY_REQUESTS":
      return "Too many attempts. Please wait a few minutes and try again.";
    default:
      return error.message || "Something went wrong. Please try again.";
  }
}
