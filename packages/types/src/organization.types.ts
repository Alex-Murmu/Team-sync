import type { z } from "zod";
import type {
  departmentCreateSchema,
  departmentDeleteSchema,
  departmentUpdateSchema,
  invitationCreateSchema,
  invitationRevokeSchema,
  invitationStatusSchema,
  invitationTokenSchema,
  memberRemoveSchema,
  memberUpdateSchema,
  organizationCreateSchema,
  organizationIdSchema,
  organizationRoleSchema,
  organizationSwitchSchema,
  organizationUpdateSchema,
  organizationVerifySchema,
} from "@team-sync/validators";
import type { Id } from "./common.types";
import type { Profile, PublicUserSummary } from "./user.types";

export type OrganizationRole = z.infer<typeof organizationRoleSchema>;
export type InvitationStatus = z.infer<typeof invitationStatusSchema>;

export type OrganizationCreateInput = z.infer<typeof organizationCreateSchema>;
export type OrganizationUpdateInput = z.infer<typeof organizationUpdateSchema>;
export type OrganizationIdInput = z.infer<typeof organizationIdSchema>;
export type OrganizationSwitchInput = z.infer<typeof organizationSwitchSchema>;
export type OrganizationVerifyInput = z.infer<typeof organizationVerifySchema>;

export type MemberUpdateInput = z.infer<typeof memberUpdateSchema>;
export type MemberRemoveInput = z.infer<typeof memberRemoveSchema>;

export type InvitationCreateInput = z.infer<typeof invitationCreateSchema>;
export type InvitationRevokeInput = z.infer<typeof invitationRevokeSchema>;
export type InvitationTokenInput = z.infer<typeof invitationTokenSchema>;

export type DepartmentCreateInput = z.infer<typeof departmentCreateSchema>;
export type DepartmentUpdateInput = z.infer<typeof departmentUpdateSchema>;
export type DepartmentDeleteInput = z.infer<typeof departmentDeleteSchema>;

export interface OrganizationMemberRecord {
  id: Id;
  organizationId: Id;
  userId: Id;
  departmentId: Id | null;
  role: OrganizationRole;
  createdAt: Date;
  updatedAt: Date;
  user: Pick<Profile, "id" | "name" | "email" | "avatarUrl" | "headline">;
  department: { id: Id; name: string } | null;
}

export interface OrganizationSummary {
  id: Id;
  name: string;
  slug: string;
  logoUrl: string | null;
  website: string | null;
  createdAt: Date;
  role: OrganizationRole;
  joinedAt: Date;
  memberCount: number;
  departmentCount: number;
  pendingInvitations: number;
  isActive: boolean;
}

export type OrganizationOption = Pick<
  OrganizationSummary,
  "id" | "name" | "role"
>;

export interface DepartmentSummary {
  id: Id;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt?: Date;
  _count: { members: number };
}

export interface PendingInvitation {
  id: Id;
  email: string;
  role: OrganizationRole;
  status: InvitationStatus;
  token: string;
  expiresAt: Date;
  createdAt: Date;
  invitedBy: { name: string } | null;
  department: { id: Id; name: string } | null;
}

export interface OrganizationDetail {
  organization: {
    id: Id;
    name: string;
    slug: string;
    logoUrl: string | null;
    website: string | null;
    createdAt: Date;
    updatedAt: Date;
    createdBy: Pick<PublicUserSummary, "name" | "email"> | null;
  };
  viewerRole: OrganizationRole;
  canManage: boolean;
  members: OrganizationMemberRecord[];
  departments: DepartmentSummary[];
  invitations: PendingInvitation[];
}
