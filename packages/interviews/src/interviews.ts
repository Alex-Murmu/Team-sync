import {
  embedText,
  evaluateAnswer,
  generateFollowUpQuestion,
  generateInterviewQuestions,
  summarizeInterview,
  splitIntoChunks,
  toVectorLiteral,
} from "@team-sync/ai";
import { AppError } from "@team-sync/errors";
import { prisma, query, type Prisma } from "@team-sync/database";
import type {
  InterviewAnswerInput,
  InterviewCreateInput,
  InterviewListEntry,
  InterviewSessionDetail,
} from "@team-sync/types";

const sessionInclude = {
  questions: { orderBy: { position: "asc" } },
  resume: { select: { fileName: true } },
} satisfies Prisma.InterviewSessionInclude;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, max = 300): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function asStringArray(value: unknown, maxItems = 12): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, maxItems);
}

async function findOwnedSession(userId: string, id: string) {
  const session = await prisma.interviewSession.findFirst({
    where: { id, userId },
    include: sessionInclude,
  });

  if (!session) {
    throw new AppError("NOT_FOUND", "Interview not found");
  }

  return session;
}

/**
 * pgvector retrieval over the candidate's parsed resumes. Falls back to
 * in-memory chunking when embeddings have not been generated yet.
 */
async function retrieveResumeChunks({
  userId,
  resumeId,
  queryText,
}: {
  userId: string;
  resumeId: string | null;
  queryText: string;
}): Promise<string[]> {
  try {
    const vector = toVectorLiteral(embedText(queryText));
    const result = await query<{ content: string }>(
      `SELECT c.content
         FROM document_chunks c
         JOIN resumes r ON r.id = c.owner_id AND r.user_id = $1
        WHERE c.owner_type = 'RESUME'
          AND c.embedding IS NOT NULL
          AND ($2::uuid IS NULL OR c.owner_id = $2::uuid)
        ORDER BY c.embedding <=> $3::vector
        LIMIT 6`,
      [userId, resumeId, vector]
    );

    return result.rows.map((row) => row.content).filter(Boolean);
  } catch (error) {
    // Retrieval is an enhancement; an interview can always fall back to the
    // stored parsed text or the plain profile.
    console.error(
      "[interview] vector retrieval failed:",
      error instanceof Error ? error.message : error
    );
    return [];
  }
}

function structuredResumeContext(parsedJson: Prisma.JsonValue | null): string[] {
  if (!isRecord(parsedJson)) return [];

  const chunks: string[] = [];
  const summary = asString(parsedJson.summary, 1200);
  if (summary) chunks.push(`Resume summary: ${summary}`);

  const skills = asStringArray(parsedJson.skills, 30);
  if (skills.length > 0) chunks.push(`Resume skills: ${skills.join(", ")}`);

  const experience = Array.isArray(parsedJson.experience)
    ? parsedJson.experience.slice(0, 6)
    : [];
  const roles: string[] = [];

  for (const entry of experience) {
    if (!isRecord(entry)) continue;
    const title = asString(entry.title, 120);
    const company = asString(entry.company, 120);
    const start = asString(entry.startDate, 20);
    const end = asString(entry.endDate, 20) || "present";
    const description = asString(entry.description, 400);
    const line =
      [title, company].filter(Boolean).join(" at ") +
      (start ? ` (${start} – ${end})` : "") +
      (description ? `: ${description}` : "");
    if (line) roles.push(line);
  }

  if (roles.length > 0) chunks.push(`Resume experience:\n${roles.join("\n")}`);

  const education = Array.isArray(parsedJson.education)
    ? parsedJson.education.slice(0, 4)
    : [];
  const degrees: string[] = [];

  for (const entry of education) {
    if (!isRecord(entry)) continue;
    const degree = asString(entry.degree, 120);
    const institution = asString(entry.institution, 160);
    const line = [degree, institution].filter(Boolean).join(", ");
    if (line) degrees.push(line);
  }

  if (degrees.length > 0) chunks.push(`Resume education:\n${degrees.join("\n")}`);

  return chunks;
}

async function buildInterviewContext(userId: string, input: InterviewCreateInput) {
  const [profile, requestedResume] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        headline: true,
        bio: true,
        location: true,
        desiredRole: true,
        yearsExperience: true,
        skills: {
          orderBy: [{ level: "desc" }, { name: "asc" }],
          take: 10,
          select: { name: true },
        },
      },
    }),
    input.resumeId
      ? prisma.resume.findFirst({
          where: { id: input.resumeId, userId },
          select: {
            id: true,
            status: true,
            fileName: true,
            parsedText: true,
            parsedJson: true,
          },
        })
      : prisma.resume.findFirst({
          where: { userId, isPrimary: true },
          select: {
            id: true,
            status: true,
            fileName: true,
            parsedText: true,
            parsedJson: true,
          },
        }),
  ]);

  if (input.resumeId && !requestedResume) {
    throw new AppError("NOT_FOUND", "Resume not found");
  }

  const resume = requestedResume;
  const techStack =
    input.techStack.length > 0
      ? input.techStack
      : (profile?.skills.map((skill) => skill.name) ?? []).slice(0, 8);

  const queryText = [
    input.targetRole,
    ...techStack,
    input.context,
    resume?.parsedText?.slice(0, 600) ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  let contextChunks = await retrieveResumeChunks({
    userId,
    resumeId: resume?.id ?? null,
    queryText,
  });

  if (contextChunks.length === 0 && resume?.parsedText) {
    contextChunks = splitIntoChunks(resume.parsedText, {
      size: 1200,
      overlap: 150,
    }).slice(0, 4);
  }

  const profileLines = [
    profile?.headline ? `Headline: ${profile.headline}` : "",
    profile?.desiredRole ? `Desired role: ${profile.desiredRole}` : "",
    profile?.yearsExperience !== null &&
    profile?.yearsExperience !== undefined
      ? `Years of experience: ${profile.yearsExperience}`
      : "",
    profile?.location ? `Location: ${profile.location}` : "",
    profile?.bio ? `Bio: ${profile.bio.slice(0, 800)}` : "",
    profile?.skills.length
      ? `Profile skills: ${profile.skills.map((skill) => skill.name).join(", ")}`
      : "",
  ].filter(Boolean);

  if (profileLines.length > 0) {
    contextChunks.unshift(profileLines.join("\n"));
  }

  if (resume?.parsedJson) {
    contextChunks.push(...structuredResumeContext(resume.parsedJson));
  }

  if (input.context) {
    contextChunks.push(`Extra context from the candidate: ${input.context}`);
  }

  return {
    resumeId: resume?.id ?? null,
    techStack,
    contextChunks: contextChunks.filter(Boolean).slice(0, 12),
  };
}

export async function createInterview(
  userId: string,
  input: InterviewCreateInput
): Promise<InterviewSessionDetail> {
  const { resumeId, techStack, contextChunks } = await buildInterviewContext(
    userId,
    input
  );

  const questions = await generateInterviewQuestions({
    targetRole: input.targetRole,
    difficulty: input.difficulty,
    techStack,
    contextChunks,
    count: input.questionCount,
  });

  if (questions.length === 0) {
    throw new AppError(
      "INTERVIEW_STATE",
      "Could not generate interview questions"
    );
  }

  return prisma.interviewSession.create({
    data: {
      userId,
      resumeId,
      targetRole: input.targetRole,
      difficulty: input.difficulty,
      techStack,
      durationMinutes: input.durationMinutes,
      questionCount: input.questionCount,
      context: input.context || null,
      questions: {
        create: questions.map((question, index) => ({
          position: index,
          prompt: question.prompt,
          category: question.category,
          expectedPoints: question.expectedPoints,
        })),
      },
    },
    include: sessionInclude,
  });
}

export async function listInterviews(
  userId: string
): Promise<InterviewListEntry[]> {
  const sessions = await prisma.interviewSession.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      targetRole: true,
      difficulty: true,
      status: true,
      durationMinutes: true,
      questionCount: true,
      overallScore: true,
      createdAt: true,
      startedAt: true,
      completedAt: true,
      questions: { select: { answeredAt: true, score: true } },
    },
  });

  return sessions.map(({ questions, ...session }) => ({
    ...session,
    answered: questions.filter((question) => question.answeredAt !== null).length,
    questionTotal: questions.length,
    scoredQuestions: questions.filter((question) => question.score !== null).length,
  }));
}

export async function getInterview(
  userId: string,
  id: string
): Promise<InterviewSessionDetail> {
  return findOwnedSession(userId, id);
}

export async function getInterviewStats(userId: string) {
  const [aggregate, completed, latest] = await Promise.all([
    prisma.interviewSession.aggregate({
      where: { userId, status: "EVALUATED" },
      _avg: { overallScore: true },
      _max: { overallScore: true },
      _count: { _all: true },
    }),
    prisma.interviewSession.count({
      where: { userId, status: "EVALUATED" },
    }),
    prisma.interviewSession.findFirst({
      where: { userId, status: "EVALUATED" },
      orderBy: { completedAt: "desc" },
      select: { id: true, overallScore: true, targetRole: true, completedAt: true },
    }),
  ]);

  return {
    completed,
    averageScore:
      aggregate._avg.overallScore === null
        ? null
        : Math.round(aggregate._avg.overallScore),
    bestScore: aggregate._max.overallScore,
    latest,
  };
}

export async function startInterview(
  userId: string,
  id: string
): Promise<InterviewSessionDetail> {
  const session = await findOwnedSession(userId, id);

  if (session.status === "EVALUATED" || session.status === "EVALUATING") {
    throw new AppError(
      "INTERVIEW_STATE",
      "This interview has already been completed"
    );
  }

  if (session.status === "IN_PROGRESS") return session;

  await prisma.interviewSession.update({
    where: { id: session.id },
    data: { status: "IN_PROGRESS", startedAt: session.startedAt ?? new Date() },
  });

  return findOwnedSession(userId, id);
}

/**
 * Stores the candidate's answer and, when it is thin, appends one tailored
 * follow-up directly after the source question.
 */
export async function saveInterviewAnswer(
  userId: string,
  input: InterviewAnswerInput
) {
  const session = await findOwnedSession(userId, input.id);

  if (session.status !== "IN_PROGRESS") {
    throw new AppError(
      "INTERVIEW_STATE",
      "Start the interview before answering questions"
    );
  }

  const question = session.questions.find(
    (entry) => entry.id === input.questionId
  );

  if (!question) {
    throw new AppError("NOT_FOUND", "Question not found in this interview");
  }

  const followUpsForQuestion = await prisma.interviewQuestion.count({
    where: { sessionId: session.id, sourceQuestionId: question.id },
  });
  const totalFollowUps = await prisma.interviewQuestion.count({
    where: { sessionId: session.id, isFollowUp: true },
  });

  const followUp =
    question.isFollowUp || followUpsForQuestion > 0 || totalFollowUps >= 3
      ? null
      : await generateFollowUpQuestion({
          question: {
            prompt: question.prompt,
            category: question.category,
            expectedPoints: question.expectedPoints,
          },
          answer: input.answer,
          existingFollowUps: totalFollowUps,
        });

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.interviewQuestion.update({
      where: { id: question.id },
      data: { answer: input.answer, answeredAt: new Date() },
    });

    if (!followUp) return { saved, followUp: null };

    const maxPosition = Math.max(
      ...session.questions.map((entry) => entry.position)
    );

    // Keep the follow-up adjacent to the answer it probes by making room in
    // the ordered list instead of appending it to the end of the interview.
    if (question.position < maxPosition) {
      const later = await tx.interviewQuestion.findMany({
        where: { sessionId: session.id, position: { gt: question.position } },
        orderBy: { position: "desc" },
        select: { id: true, position: true },
      });

      for (const entry of later) {
        await tx.interviewQuestion.update({
          where: { id: entry.id },
          data: { position: entry.position + 1 },
        });
      }
    }

    const created = await tx.interviewQuestion.create({
      data: {
        sessionId: session.id,
        position: question.position + 1,
        prompt: followUp.prompt,
        category: followUp.category,
        expectedPoints: followUp.expectedPoints,
        isFollowUp: true,
        sourceQuestionId: question.id,
      },
    });

    return { saved, followUp: created };
  });

  return {
    question: updated.saved,
    followUp: updated.followUp,
  };
}

/** Marks the session ready for evaluation; the caller queues the job. */
export async function markInterviewComplete(userId: string, id: string) {
  const session = await findOwnedSession(userId, id);

  if (session.status === "EVALUATED") {
    return { status: "EVALUATED" as const };
  }

  const answered = session.questions.filter(
    (question) => (question.answer ?? "").trim().length > 0
  ).length;

  if (answered === 0) {
    throw new AppError(
      "INTERVIEW_NO_ANSWERS",
      "Answer at least one question before finishing"
    );
  }

  await prisma.interviewSession.update({
    where: { id: session.id },
    data: {
      status: "EVALUATING",
      completedAt: new Date(),
      evaluationError: null,
    },
  });

  return { status: "EVALUATING" as const };
}

/**
 * Scores every answer, aggregates a scorecard and stores the report. Shared by
 * the BullMQ worker and the API fallback, and idempotent once evaluated.
 */
export async function evaluateInterviewSession(
  interviewId: string
): Promise<{ interviewId: string; status: "EVALUATED"; overallScore: number }> {
  const session = await prisma.interviewSession.findUnique({
    where: { id: interviewId },
    include: { questions: { orderBy: { position: "asc" } } },
  });

  if (!session) {
    throw new AppError("NOT_FOUND", "Interview not found");
  }

  if (session.status === "EVALUATED") {
    return {
      interviewId,
      status: "EVALUATED",
      overallScore: session.overallScore ?? 0,
    };
  }

  const answered = session.questions.filter(
    (question) => (question.answer ?? "").trim().length > 0
  );

  if (answered.length === 0) {
    await prisma.interviewSession.update({
      where: { id: interviewId },
      data: {
        status: "FAILED",
        evaluationError: "No answers were submitted",
      },
    });

    throw new AppError("INTERVIEW_NO_ANSWERS", "No answers were submitted");
  }

  try {
    const evaluations: Array<{
      questionId: string;
      category: string;
      score: number;
      strengths: string[];
      improvements: string[];
    }> = [];

    for (const question of answered) {
      const evaluation = await evaluateAnswer({
        question: {
          prompt: question.prompt,
          category: question.category,
          expectedPoints: question.expectedPoints,
        },
        answer: question.answer ?? "",
      });

      await prisma.interviewQuestion.update({
        where: { id: question.id },
        data: {
          technical: evaluation.technical,
          clarity: evaluation.clarity,
          depth: evaluation.depth,
          score: evaluation.score,
          feedback: evaluation.feedback,
          strengths: evaluation.strengths,
          improvements: evaluation.improvements,
        },
      });

      evaluations.push({
        questionId: question.id,
        category: question.category,
        score: evaluation.score,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
      });
    }

    const overallScore = Math.round(
      evaluations.reduce((sum, entry) => sum + entry.score, 0) /
        evaluations.length
    );

    const categoryMap = new Map<string, number[]>();
    for (const entry of evaluations) {
      const bucket = categoryMap.get(entry.category) ?? [];
      bucket.push(entry.score);
      categoryMap.set(entry.category, bucket);
    }

    const categoryScores = [...categoryMap.entries()].map(
      ([category, scores]) => ({
        category,
        score: Math.round(
          scores.reduce((sum, score) => sum + score, 0) / scores.length
        ),
      })
    );

    const strengths = [
      ...new Set(evaluations.flatMap((entry) => entry.strengths)),
    ].slice(0, 5);
    const improvements = [
      ...new Set(evaluations.flatMap((entry) => entry.improvements)),
    ].slice(0, 5);

    const summary = await summarizeInterview({
      targetRole: session.targetRole,
      answered: answered.length,
      total: session.questions.length,
      overallScore,
      categoryScores,
      strengths,
      improvements,
    });

    await prisma.interviewSession.update({
      where: { id: interviewId },
      data: {
        status: "EVALUATED",
        overallScore,
        summary,
        strengths,
        improvements,
        evaluatedAt: new Date(),
        completedAt: session.completedAt ?? new Date(),
        evaluationError: null,
      },
    });

    return { interviewId, status: "EVALUATED", overallScore };
  } catch (error) {
    const message =
      error instanceof Error ? error.message.slice(0, 500) : "Evaluation failed";

    await prisma.interviewSession.update({
      where: { id: interviewId },
      data: { status: "FAILED", evaluationError: message },
    });

    throw error;
  }
}

export async function regenerateInterviewQuestions(
  userId: string,
  id: string
): Promise<InterviewSessionDetail> {
  const session = await findOwnedSession(userId, id);

  if (session.status !== "DRAFT") {
    throw new AppError(
      "INTERVIEW_STATE",
      "Questions can only be regenerated before the interview starts"
    );
  }

  const { contextChunks } = await buildInterviewContext(userId, {
    targetRole: session.targetRole,
    difficulty: session.difficulty,
    techStack: session.techStack,
    durationMinutes: session.durationMinutes,
    questionCount: session.questionCount,
    resumeId: session.resumeId,
    context: session.context ?? "",
  });

  const questions = await generateInterviewQuestions({
    targetRole: session.targetRole,
    difficulty: session.difficulty,
    techStack: session.techStack,
    contextChunks,
    count: session.questionCount,
  });

  if (questions.length === 0) {
    throw new AppError("INTERVIEW_STATE", "Could not generate questions");
  }

  await prisma.$transaction([
    prisma.interviewQuestion.deleteMany({ where: { sessionId: session.id } }),
    ...questions.map((question, index) =>
      prisma.interviewQuestion.create({
        data: {
          sessionId: session.id,
          position: index,
          prompt: question.prompt,
          category: question.category,
          expectedPoints: question.expectedPoints,
        },
      })
    ),
  ]);

  return findOwnedSession(userId, id);
}

export async function deleteInterview(
  userId: string,
  id: string
): Promise<void> {
  const session = await findOwnedSession(userId, id);

  if (session.status === "EVALUATING") {
    throw new AppError(
      "INTERVIEW_STATE",
      "Wait for the evaluation to finish before deleting"
    );
  }

  await prisma.interviewSession.delete({ where: { id: session.id } });
}
