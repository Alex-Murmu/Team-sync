import type { OrganizationRole } from "@team-sync/types";

export const ROLE_LABEL: Record<OrganizationRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  RECRUITER: "Recruiter",
  INTERVIEWER: "Interviewer",
};

export const ROLE_DESCRIPTION: Record<OrganizationRole, string> = {
  OWNER: "Full control, including billing and workspace settings.",
  ADMIN: "Manages people, departments and invitations.",
  RECRUITER: "Runs hiring pipelines and reviews candidates.",
  INTERVIEWER: "Conducts interviews and leaves feedback.",
};

export const ROLE_VARIANT: Record<
  OrganizationRole,
  "default" | "secondary" | "outline"
> = {
  OWNER: "default",
  ADMIN: "secondary",
  RECRUITER: "secondary",
  INTERVIEWER: "outline",
};

export const ORGANIZATION_ROLES: OrganizationRole[] = [
  "OWNER",
  "ADMIN",
  "RECRUITER",
  "INTERVIEWER",
];

export function isPrivilegedRole(role: OrganizationRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

/**
 * Mirrors the server-side RBAC rule: admins manage recruiters and
 * interviewers, owners manage everyone.
 */
export function canAssignRole(
  viewerRole: OrganizationRole,
  role: OrganizationRole
): boolean {
  return viewerRole === "OWNER" || !isPrivilegedRole(role);
}

export function canManageMember(
  viewerRole: OrganizationRole,
  memberRole: OrganizationRole
): boolean {
  return viewerRole === "OWNER" || !isPrivilegedRole(memberRole);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function inviteLink(token: string): string {
  return `${typeof window === "undefined" ? "" : window.location.origin}/invite/${token}`;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
