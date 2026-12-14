import {
  avatarCompleteSchema,
  avatarUploadSchema,
  educationSchema,
  educationUpdateSchema,
  experienceSchema,
  experienceUpdateSchema,
  idSchema,
  profileUpdateSchema,
  projectSchema,
  projectUpdateSchema,
  skillSchema,
  skillUpdateSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { getProfileCompletionHandler } from "./completion.handler";
import { confirmAvatarHandler } from "./confirm-avatar.handler";
import { createAvatarUploadHandler } from "./create-avatar-upload.handler";
import {
  createEducationHandler,
  deleteEducationHandler,
  listEducationHandler,
  updateEducationHandler,
} from "./education.handlers";
import {
  createExperienceHandler,
  deleteExperienceHandler,
  listExperienceHandler,
  updateExperienceHandler,
} from "./experience.handlers";
import { getProfileHandler } from "./get.handler";
import {
  createProjectHandler,
  deleteProjectHandler,
  listProjectsHandler,
  updateProjectHandler,
} from "./project.handlers";
import {
  createSkillHandler,
  deleteSkillHandler,
  listSkillsHandler,
  updateSkillHandler,
} from "./skill.handlers";
import { updateProfileHandler } from "./update.handler";

const educationRouter = router({
  list: protectedProcedure.query(listEducationHandler),
  create: protectedProcedure
    .input(educationSchema)
    .mutation(createEducationHandler),
  update: protectedProcedure
    .input(educationUpdateSchema)
    .mutation(updateEducationHandler),
  delete: protectedProcedure
    .input(idSchema)
    .mutation(deleteEducationHandler),
});

const experienceRouter = router({
  list: protectedProcedure.query(listExperienceHandler),
  create: protectedProcedure
    .input(experienceSchema)
    .mutation(createExperienceHandler),
  update: protectedProcedure
    .input(experienceUpdateSchema)
    .mutation(updateExperienceHandler),
  delete: protectedProcedure
    .input(idSchema)
    .mutation(deleteExperienceHandler),
});

const skillRouter = router({
  list: protectedProcedure.query(listSkillsHandler),
  create: protectedProcedure.input(skillSchema).mutation(createSkillHandler),
  update: protectedProcedure
    .input(skillUpdateSchema)
    .mutation(updateSkillHandler),
  delete: protectedProcedure.input(idSchema).mutation(deleteSkillHandler),
});

const projectRouter = router({
  list: protectedProcedure.query(listProjectsHandler),
  create: protectedProcedure.input(projectSchema).mutation(createProjectHandler),
  update: protectedProcedure
    .input(projectUpdateSchema)
    .mutation(updateProjectHandler),
  delete: protectedProcedure.input(idSchema).mutation(deleteProjectHandler),
});

export const profileRouter = router({
  get: protectedProcedure.query(getProfileHandler),

  update: protectedProcedure
    .input(profileUpdateSchema)
    .mutation(updateProfileHandler),

  completion: protectedProcedure.query(getProfileCompletionHandler),

  createAvatarUpload: protectedProcedure
    .input(avatarUploadSchema)
    .mutation(createAvatarUploadHandler),

  confirmAvatar: protectedProcedure
    .input(avatarCompleteSchema)
    .mutation(confirmAvatarHandler),

  education: educationRouter,
  experience: experienceRouter,
  skills: skillRouter,
  projects: projectRouter,
});
