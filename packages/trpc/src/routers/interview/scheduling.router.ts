import { z } from "zod";
import {
  interviewBookingSchema,
  interviewFeedbackSchema,
  interviewerAssignmentSchema,
  interviewSlotCreateSchema,
  interviewSlotIdSchema,
  hiringDecisionSchema,
  offerCreateSchema,
  offerRespondSchema,
  organizationIdSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import {
  bookInterviewSlot,
  createInterviewSlot,
  getInterviewFeedback,
  getMyBookings,
  getOrgBookings,
  assignInterviewer,
  listInterviewerAssignments,
  makeHiringDecision,
  getHiringDecision,
  createOffer,
  respondToOffer,
  getOffer,
  submitInterviewFeedback,
  listInterviewSlots,
} from "@team-sync/interviews";

export const interviewSchedulingRouter = router({
  createSlot: protectedProcedure
    .input(interviewSlotCreateSchema.extend({ jobId: z.string().uuid() }))
    .mutation(async ({ input: { jobId, ...slotInput }, ctx }) => {
      return await createInterviewSlot(ctx.user.sub, jobId, slotInput);
    }),

  listSlots: protectedProcedure
    .input(z.object({ jobId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await listInterviewSlots(input.jobId);
    }),

  bookSlot: protectedProcedure
    .input(interviewBookingSchema)
    .mutation(async ({ input, ctx }) => {
      return await bookInterviewSlot(ctx.user.sub, input);
    }),

  myBookings: protectedProcedure.query(async ({ ctx }) => {
    return await getMyBookings(ctx.user.sub);
  }),

  orgBookings: protectedProcedure
    .input(organizationIdSchema)
    .query(async ({ input, ctx }) => {
      return await getOrgBookings(ctx.user.sub, input.organizationId);
    }),

  assignInterviewer: protectedProcedure
    .input(interviewerAssignmentSchema)
    .mutation(async ({ input, ctx }) => {
      return await assignInterviewer(ctx.user.sub, input);
    }),

  listAssignments: protectedProcedure
    .input(z.object({ sessionId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await listInterviewerAssignments(input.sessionId);
    }),

  submitFeedback: protectedProcedure
    .input(interviewFeedbackSchema)
    .mutation(async ({ input, ctx }) => {
      return await submitInterviewFeedback(ctx.user.sub, input);
    }),

  listFeedback: protectedProcedure
    .input(z.object({ sessionId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await getInterviewFeedback(input.sessionId);
    }),

  makeDecision: protectedProcedure
    .input(hiringDecisionSchema)
    .mutation(async ({ input, ctx }) => {
      return await makeHiringDecision(ctx.user.sub, input);
    }),

  getDecision: protectedProcedure
    .input(z.object({ applicationId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await getHiringDecision(input.applicationId);
    }),

  createOffer: protectedProcedure
    .input(offerCreateSchema)
    .mutation(async ({ input, ctx }) => {
      return await createOffer(ctx.user.sub, input);
    }),

  respondToOffer: protectedProcedure
    .input(offerRespondSchema)
    .mutation(async ({ input, ctx }) => {
      return await respondToOffer(ctx.user.sub, input);
    }),

  getOffer: protectedProcedure
    .input(z.object({ offerId: z.string().uuid() }))
    .query(async ({ input }) => {
      return await getOffer(input.offerId);
    }),
});
