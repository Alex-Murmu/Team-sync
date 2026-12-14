import {
  requireMembership,
  requireOrganizationRole,
} from "@team-sync/organizations";
import { prisma, type Prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import { updateApplicationStatus } from "@team-sync/applications";
import type {
  HiringDecisionInput,
  HiringDecisionRecord,
  InterviewBookingInput,
  InterviewBookingRecord,
  InterviewerAssignmentInput,
  InterviewerAssignmentRecord,
  InterviewFeedbackInput,
  InterviewFeedbackRecord,
  InterviewSlotCreateInput,
  InterviewSlotRecord,
  OfferCreateInput,
  OfferRecord,
  OfferRespondInput,
} from "@team-sync/types";

export const HIRING_MANAGER_ROLES = ["OWNER", "ADMIN", "RECRUITER"] as const;

export const interviewSlotSelect = {
  id: true,
  jobId: true,
  title: true,
  startTime: true,
  endTime: true,
  timeZone: true,
  status: true,
  maxCandidates: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      organizationId: true,
    },
  },
  _count: {
    select: { bookings: true },
  },
} satisfies Prisma.InterviewSlotSelect;

export const interviewBookingSelect = {
  id: true,
  slotId: true,
  candidateId: true,
  jobId: true,
  sessionId: true,
  status: true,
  bookedAt: true,
  createdAt: true,
  updatedAt: true,
  slot: {
    select: {
      id: true,
      title: true,
      startTime: true,
      endTime: true,
      timeZone: true,
    },
  },
  candidate: {
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
    },
  },
} satisfies Prisma.InterviewBookingSelect;

export const interviewerAssignmentSelect = {
  id: true,
  sessionId: true,
  interviewerId: true,
  assignedById: true,
  assignedAt: true,
  interviewer: {
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
    },
  },
} satisfies Prisma.InterviewerAssignmentSelect;

export const interviewFeedbackSelect = {
  id: true,
  sessionId: true,
  interviewerId: true,
  overallRating: true,
  hireRecommendation: true,
  strengths: true,
  concerns: true,
  feedbackText: true,
  submittedAt: true,
  createdAt: true,
  updatedAt: true,
  interviewer: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.InterviewFeedbackSelect;

export const hiringDecisionSelect = {
  id: true,
  applicationId: true,
  decision: true,
  rationale: true,
  decidedById: true,
  decidedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.HiringDecisionSelect;

export const offerSelect = {
  id: true,
  applicationId: true,
  candidateId: true,
  sentById: true,
  position: true,
  compensation: true,
  currency: true,
  startDate: true,
  expiryDate: true,
  status: true,
  offerLetterUrl: true,
  acceptedAt: true,
  createdAt: true,
  updatedAt: true,
  application: {
    select: {
      id: true,
      jobId: true,
      candidateId: true,
      status: true,
      job: {
        select: {
          id: true,
          title: true,
          slug: true,
          organizationId: true,
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  },
  candidate: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.OfferSelect;

function requireHiringManager(
  membershipRole: string,
  action: string
): void {
  if (
    !HIRING_MANAGER_ROLES.includes(
      membershipRole as "OWNER" | "ADMIN" | "RECRUITER"
    )
  ) {
    throw new AppError("FORBIDDEN", `${action} requires a hiring role`);
  }
}

async function requireJobAndOrg(
  userId: string,
  jobId: string
) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, status: true, organizationId: true },
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const membership = await requireMembership(userId, job.organizationId);
  requireHiringManager(
    membership.role as unknown as string,
    "Manage interviews"
  );

  return job;
}

/** Scheduling */

export async function createInterviewSlot(
  recruiterId: string,
  jobId: string,
  input: InterviewSlotCreateInput
) {
  const job = await requireJobAndOrg(recruiterId, jobId);

  if (new Date(input.endTime) <= new Date(input.startTime)) {
    throw new AppError("BAD_REQUEST", "End time must be after start time");
  }

  const slot = await prisma.interviewSlot.create({
    data: {
      jobId,
      title: input.title || "Interview",
      startTime: new Date(input.startTime),
      endTime: new Date(input.endTime),
      timeZone: input.timeZone,
      maxCandidates: input.maxCandidates,
      createdById: recruiterId,
    },
    select: interviewSlotSelect,
  });

  return { slot };
}

export async function listInterviewSlots(
  jobId: string
): Promise<{ slots: InterviewSlotRecord[] }> {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, organizationId: true },
  });

  if (!job) {
    throw new AppError("NOT_FOUND", "Job not found");
  }

  const now = new Date();
  const slots = await prisma.interviewSlot.findMany({
    where: {
      jobId,
      status: "AVAILABLE",
      endTime: { gt: now },
    },
    select: interviewSlotSelect,
    orderBy: { startTime: "asc" },
  });

  return { slots };
}

export async function bookInterviewSlot(
  candidateId: string,
  input: InterviewBookingInput
) {
  const slot = await prisma.interviewSlot.findUnique({
    where: { id: input.slotId },
    select: {
      id: true,
      status: true,
      maxCandidates: true,
      jobId: true,
      job: {
        select: {
          id: true,
          status: true,
          organizationId: true,
          title: true,
        },
      },
      _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
    },
  });

  if (!slot) {
    throw new AppError("NOT_FOUND", "Interview slot not found");
  }

  if (slot.status !== "AVAILABLE") {
    throw new AppError("BAD_REQUEST", "This slot is no longer available");
  }

  const confirmed = slot._count.bookings;
  if (confirmed >= slot.maxCandidates) {
    throw new AppError("BAD_REQUEST", "This slot is fully booked");
  }

  if (slot.job.status !== "PUBLISHED") {
    throw new AppError("FORBIDDEN", "Cannot book interviews for unpublished roles");
  }

  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.interviewBooking.create({
      data: {
        slotId: input.slotId,
        candidateId,
        jobId: slot.jobId,
        status: "CONFIRMED",
        bookedAt: new Date(),
      },
      select: interviewBookingSelect,
    });

    // Create a linked interview session so interviewers can give feedback.
    const session = await tx.interviewSession.create({
      data: {
        userId: candidateId,
        targetRole: slot.job.title,
        difficulty: "MEDIUM",
        techStack: [],
        durationMinutes: 30,
        questionCount: 0,
        status: "DRAFT",
      },
    });

    await tx.interviewBooking.update({
      where: { id: created.id },
      data: { sessionId: session.id },
    });

    return { booking: created, session };
  });

  return { booking: booking.booking, session: booking.session };
}

export async function getMyBookings(candidateId: string) {
  const bookings = await prisma.interviewBooking.findMany({
    where: { candidateId },
    select: interviewBookingSelect,
    orderBy: { createdAt: "desc" },
  });

  return { bookings };
}

export async function getOrgBookings(
  recruiterId: string,
  organizationId: string
) {
  const membership = await requireMembership(
    recruiterId,
    organizationId
  );
  requireHiringManager(
    membership.role as unknown as string,
    "View org bookings"
  );

  const bookings = await prisma.interviewBooking.findMany({
    where: { job: { organizationId } },
    select: interviewBookingSelect,
    orderBy: { createdAt: "desc" },
  });

  return { bookings };
}

/** Interviewer assignments */

export async function assignInterviewer(
  recruiterId: string,
  input: InterviewerAssignmentInput
) {
  const session = await prisma.interviewSession.findUnique({
    where: { id: input.sessionId },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!session) {
    throw new AppError("NOT_FOUND", "Interview session not found");
  }

  // The booking links the session to a job + org.
  const booking = await prisma.interviewBooking.findFirst({
    where: { sessionId: input.sessionId },
    select: {
      id: true,
      job: { select: { organizationId: true } },
    },
  });

  if (!booking) {
    throw new AppError("NOT_FOUND", "Booking not found for this session");
  }

  const membership = await requireMembership(
    recruiterId,
    booking.job.organizationId
  );
  requireHiringManager(membership.role as unknown as string, "Assign interviewers");

  const assignment = await prisma.interviewerAssignment.create({
    data: {
      sessionId: input.sessionId,
      interviewerId: input.interviewerId,
      assignedById: recruiterId,
    },
    select: interviewerAssignmentSelect,
  });

  return { assignment };
}

export async function listInterviewerAssignments(sessionId: string) {
  const assignments = await prisma.interviewerAssignment.findMany({
    where: { sessionId },
    select: interviewerAssignmentSelect,
    orderBy: { assignedAt: "asc" },
  });

  return { assignments };
}

/** Interviewer feedback / scorecard */

export async function submitInterviewFeedback(
  interviewerId: string,
  input: InterviewFeedbackInput
) {
  const assignment = await prisma.interviewerAssignment.findUnique({
    where: {
      sessionId_interviewerId: {
        sessionId: input.sessionId,
        interviewerId,
      },
    },
    select: { id: true },
  });

  if (!assignment) {
    throw new AppError(
      "FORBIDDEN",
      "You are not assigned to interview this session"
    );
  }

  const feedback = await prisma.interviewFeedback.upsert({
    where: {
      sessionId_interviewerId: {
        sessionId: input.sessionId,
        interviewerId,
      },
    },
    update: {
      overallRating: input.overallRating,
      hireRecommendation: input.hireRecommendation,
      strengths: input.strengths,
      concerns: input.concerns,
      feedbackText: input.feedbackText,
      submittedAt: new Date(),
    },
    create: {
      sessionId: input.sessionId,
      interviewerId,
      overallRating: input.overallRating,
      hireRecommendation: input.hireRecommendation,
      strengths: input.strengths,
      concerns: input.concerns,
      feedbackText: input.feedbackText,
      submittedAt: new Date(),
    },
    select: interviewFeedbackSelect,
  });

  return { feedback };
}

export async function getInterviewFeedback(sessionId: string) {
  const feedback = await prisma.interviewFeedback.findMany({
    where: { sessionId },
    select: interviewFeedbackSelect,
    orderBy: { submittedAt: "desc" },
  });

  return { feedback };
}

/** Hiring decisions */

export async function makeHiringDecision(
  recruiterId: string,
  input: HiringDecisionInput
) {
  const application = await prisma.application.findUnique({
    where: { id: input.applicationId },
    select: {
      id: true,
      status: true,
      jobId: true,
      job: { select: { organizationId: true } },
    },
  });

  if (!application) {
    throw new AppError("NOT_FOUND", "Application not found");
  }

  const membership = await requireMembership(
    recruiterId,
    application.job.organizationId
  );
  requireHiringManager(membership.role as unknown as string, "Make hiring decisions");

  const decision = await prisma.hiringDecision.upsert({
    where: { applicationId: input.applicationId },
    update: {
      decision: input.decision,
      rationale: input.rationale,
      decidedById: recruiterId,
      decidedAt: new Date(),
    },
    create: {
      applicationId: input.applicationId,
      decision: input.decision,
      rationale: input.rationale,
      decidedById: recruiterId,
      decidedAt: new Date(),
    },
    select: hiringDecisionSelect,
  });

  // Advance the application pipeline based on the decision.
  const nextStatus =
    input.decision === "HIRE"
      ? "OFFER"
      : input.decision === "REJECT"
      ? "REJECTED"
      : application.status;

  if (nextStatus !== application.status) {
    await updateApplicationStatus(recruiterId, {
      applicationId: input.applicationId,
      status: nextStatus,
      note: `Hiring decision: ${input.decision}. ${input.rationale}`.trim(),
    });
  }

  return { decision };
}

export async function getHiringDecision(applicationId: string) {
  const decision = await prisma.hiringDecision.findUnique({
    where: { applicationId },
    select: hiringDecisionSelect,
  });

  if (!decision) {
    throw new AppError("NOT_FOUND", "Hiring decision not found");
  }

  return { decision };
}

/** Offers */

export async function createOffer(
  recruiterId: string,
  input: OfferCreateInput
) {
  const application = await prisma.application.findUnique({
    where: { id: input.applicationId },
    select: {
      id: true,
      status: true,
      candidateId: true,
      jobId: true,
      job: { select: { organizationId: true } },
    },
  });

  if (!application) {
    throw new AppError("NOT_FOUND", "Application not found");
  }

  const membership = await requireMembership(
    recruiterId,
    application.job.organizationId
  );
  requireHiringManager(membership.role as unknown as string, "Create offers");

  if (application.status !== "OFFER") {
    throw new AppError(
      "BAD_REQUEST",
      "Offers can only be created for applications in the offer stage"
    );
  }

  const existing = await prisma.offer.findUnique({
    where: { applicationId: input.applicationId },
    select: { id: true },
  });

  if (existing) {
    throw new AppError("CONFLICT", "An offer already exists for this application");
  }

  const offer = await prisma.offer.create({
    data: {
      applicationId: input.applicationId,
      candidateId: application.candidateId,
      sentById: recruiterId,
      position: input.position,
      compensation: input.compensation,
      currency: input.currency,
      startDate: new Date(input.startDate),
      expiryDate: new Date(input.expiryDate),
      status: "SENT",
    },
    select: offerSelect,
  });

  return { offer };
}

export async function respondToOffer(
  candidateId: string,
  input: OfferRespondInput
) {
  const offer = await prisma.offer.findUnique({
    where: { id: input.offerId },
    select: {
      id: true,
      status: true,
      candidateId: true,
      applicationId: true,
      expiryDate: true,
    },
  });

  if (!offer) {
    throw new AppError("NOT_FOUND", "Offer not found");
  }

  if (offer.candidateId !== candidateId) {
    throw new AppError("FORBIDDEN", "You are not the candidate for this offer");
  }

  if (offer.status !== "SENT") {
    throw new AppError("BAD_REQUEST", "This offer has already been responded to");
  }

  if (new Date() > new Date(offer.expiryDate)) {
    throw new AppError("BAD_REQUEST", "This offer has expired");
  }

  const updated = await prisma.offer.update({
    where: { id: input.offerId },
    data: {
      status: input.accept ? "ACCEPTED" : "DECLINED",
      acceptedAt: input.accept ? new Date() : null,
    },
    select: offerSelect,
  });

  if (input.accept) {
    await prisma.$transaction([
      prisma.application.update({
        where: { id: offer.applicationId },
        data: { status: "HIRED" },
      }),
      prisma.applicationStatusHistory.create({
        data: {
          applicationId: offer.applicationId,
          fromStatus: "OFFER",
          toStatus: "HIRED",
          actorId: candidateId,
          note: "Candidate accepted the offer.",
        },
      }),
    ]);
  }

  return { offer: updated };
}

export async function getOffer(offerId: string) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    select: offerSelect,
  });

  if (!offer) {
    throw new AppError("NOT_FOUND", "Offer not found");
  }

  return { offer };
}
