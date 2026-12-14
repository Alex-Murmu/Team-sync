import {
  RESUME_MAX_BYTES,
  idSchema,
  resumeConfirmSchema,
  resumeUploadSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { confirmResumeHandler } from "./confirm.handler";
import { createResumeUploadHandler } from "./create-upload.handler";
import { downloadResumeHandler } from "./download.handler";
import { getResumeHandler } from "./get.handler";
import { importParsedResumeHandler } from "./import.handler";
import { listResumesHandler } from "./list.handler";
import {
  deleteResumeHandler,
  reparseResumeHandler,
  setPrimaryResumeHandler,
} from "./manage.handler";

export const resumeRouter = router({
  list: protectedProcedure.query(listResumesHandler),
  get: protectedProcedure.input(idSchema).query(getResumeHandler),

  createUpload: protectedProcedure
    .input(resumeUploadSchema)
    .mutation(createResumeUploadHandler),
  confirm: protectedProcedure
    .input(resumeConfirmSchema)
    .mutation(confirmResumeHandler),

  download: protectedProcedure
    .input(idSchema)
    .mutation(downloadResumeHandler),
  setPrimary: protectedProcedure
    .input(idSchema)
    .mutation(setPrimaryResumeHandler),
  reparse: protectedProcedure
    .input(idSchema)
    .mutation(reparseResumeHandler),
  importParsed: protectedProcedure
    .input(idSchema)
    .mutation(importParsedResumeHandler),
  delete: protectedProcedure.input(idSchema).mutation(deleteResumeHandler),

  limits: protectedProcedure.query(() => ({
    maxBytes: RESUME_MAX_BYTES,
    contentTypes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ] as const,
  })),
});
