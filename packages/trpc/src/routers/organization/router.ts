import {
  departmentCreateSchema,
  departmentDeleteSchema,
  departmentUpdateSchema,
  invitationCreateSchema,
  invitationRevokeSchema,
  invitationTokenSchema,
  memberRemoveSchema,
  memberUpdateSchema,
  organizationCreateSchema,
  organizationIdSchema,
  organizationSwitchSchema,
  organizationUpdateSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { createInvitationHandler } from "./invitations/create.handler";
import { acceptInvitationHandler } from "./invitations/accept.handler";
import { getInvitationHandler } from "./invitations/get.handler";
import { listInvitationsHandler } from "./invitations/list.handler";
import { revokeInvitationHandler } from "./invitations/revoke.handler";
import { createDepartmentHandler } from "./departments/create.handler";
import { listDepartmentsHandler } from "./departments/list.handler";
import { deleteDepartmentHandler } from "./departments/remove.handler";
import { updateDepartmentHandler } from "./departments/update.handler";
import { createOrganizationHandler } from "./create.handler";
import { getOrganizationHandler } from "./get.handler";
import { listOrganizationsHandler } from "./list.handler";
import { listMembersHandler } from "./members/list.handler";
import { removeMemberHandler } from "./members/remove.handler";
import { updateMemberHandler } from "./members/update.handler";
import { switchOrganizationHandler } from "./switch.handler";
import { updateOrganizationHandler } from "./update.handler";

const membersRouter = router({
  list: protectedProcedure
    .input(organizationIdSchema)
    .query(listMembersHandler),
  update: protectedProcedure
    .input(memberUpdateSchema)
    .mutation(updateMemberHandler),
  remove: protectedProcedure
    .input(memberRemoveSchema)
    .mutation(removeMemberHandler),
});

const invitationsRouter = router({
  list: protectedProcedure
    .input(organizationIdSchema)
    .query(listInvitationsHandler),
  create: protectedProcedure
    .input(invitationCreateSchema)
    .mutation(createInvitationHandler),
  revoke: protectedProcedure
    .input(invitationRevokeSchema)
    .mutation(revokeInvitationHandler),
  get: protectedProcedure
    .input(invitationTokenSchema)
    .query(getInvitationHandler),
  accept: protectedProcedure
    .input(invitationTokenSchema)
    .mutation(acceptInvitationHandler),
});

const departmentsRouter = router({
  list: protectedProcedure
    .input(organizationIdSchema)
    .query(listDepartmentsHandler),
  create: protectedProcedure
    .input(departmentCreateSchema)
    .mutation(createDepartmentHandler),
  update: protectedProcedure
    .input(departmentUpdateSchema)
    .mutation(updateDepartmentHandler),
  remove: protectedProcedure
    .input(departmentDeleteSchema)
    .mutation(deleteDepartmentHandler),
});

export const organizationRouter = router({
  list: protectedProcedure.query(listOrganizationsHandler),
  get: protectedProcedure.input(organizationIdSchema).query(getOrganizationHandler),

  create: protectedProcedure
    .input(organizationCreateSchema)
    .mutation(createOrganizationHandler),
  update: protectedProcedure
    .input(organizationUpdateSchema)
    .mutation(updateOrganizationHandler),
  switch: protectedProcedure
    .input(organizationSwitchSchema)
    .mutation(switchOrganizationHandler),

  members: membersRouter,
  invitations: invitationsRouter,
  departments: departmentsRouter,
});
