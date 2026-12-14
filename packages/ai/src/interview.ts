import type {
  AnswerEvaluation,
  FollowUpQuestionInput,
  GeneratedQuestion,
  InterviewQuestionInput,
  InterviewSummaryInput,
} from "@team-sync/types";
import { generateJson, generateText } from "./llm";

const RUBRIC_WEIGHTS = { technical: 0.5, clarity: 0.25, depth: 0.25 };

function clampScore(value: unknown, fallback = 60): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function cleanString(value: unknown, max = 400): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function stringList(value: unknown, maxItems = 5): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, maxItems);
}

function fallbackQuestions({
  targetRole,
  difficulty,
  techStack,
  count,
}: InterviewQuestionInput): GeneratedQuestion[] {
  const stack = techStack.length > 0 ? techStack : ["your main stack"];
  const questions: GeneratedQuestion[] = [
    {
      prompt: `Tell me about yourself and why you are targeting a ${targetRole} role.`,
      category: "Introduction",
      expectedPoints: ["relevant experience", "motivation", "career direction"],
    },
    {
      prompt: `Walk me through the most technically challenging project you have worked on as a ${targetRole}.`,
      category: "Project deep dive",
      expectedPoints: ["problem", "constraints", "your decisions", "measurable outcome"],
    },
  ];

  for (const technology of stack.slice(0, 3)) {
    questions.push({
      prompt:
        difficulty === "HARD"
          ? `Describe a production incident or scaling problem involving ${technology}. How did you diagnose it and what trade-offs did you choose?`
          : `How have you used ${technology} in a real project, and what did you learn?`,
      category: `Technical · ${technology}`,
      expectedPoints: ["concrete example", "trade-offs", "debugging", "result"],
    });
  }

  questions.push(
    {
      prompt:
        "Tell me about a time you disagreed with a teammate or stakeholder. How did you resolve it?",
      category: "Behavioural",
      expectedPoints: ["situation", "approach", "resolution", "reflection"],
    },
    {
      prompt:
        difficulty === "EASY"
          ? "What is a piece of feedback you received that changed how you work?"
          : "Tell me about a failure you owned. What did you change afterwards?",
      category: "Behavioural",
      expectedPoints: ["ownership", "specific change", "result"],
    },
    {
      prompt: `How would you design a reliable system for a ${targetRole} team, and which metrics would tell you it is healthy?`,
      category: "Design",
      expectedPoints: ["requirements", "components", "failure modes", "monitoring"],
    }
  );

  return questions.slice(0, Math.max(1, Math.min(count, 10)));
}

export async function generateInterviewQuestions(
  input: InterviewQuestionInput
): Promise<GeneratedQuestion[]> {
  const context = input.contextChunks.join("\n---\n").slice(0, 6000);

  const parsed = await generateJson<unknown>({
    system:
      "You are a senior interviewer. Produce fair, specific interview questions. " +
      "Return only a JSON array, no markdown.",
    prompt:
      `Create ${input.count} interview questions for a ${input.difficulty} ` +
      `${input.targetRole} interview using this stack: ${input.techStack.join(", ") || "not specified"}. ` +
      "Return objects with keys: prompt (string), category (string), " +
      "expectedPoints (string[] of 2-4 things a strong answer should cover). " +
      "Use the candidate context only if it is relevant; never invent experience.\n\n" +
      `Candidate context:\n${context || "(none)"}`,
    fallback: () => fallbackQuestions(input),
    maxTokens: 1600,
  });

  if (!Array.isArray(parsed)) return fallbackQuestions(input);

  const questions = parsed
    .map((item) => {
      const entry = (item ?? {}) as Record<string, unknown>;
      return {
        prompt: cleanString(entry.prompt, 500),
        category: cleanString(entry.category, 80) || "General",
        expectedPoints: stringList(entry.expectedPoints, 4),
      };
    })
    .filter((question) => question.prompt.length > 0)
    .slice(0, Math.max(1, Math.min(input.count, 10)));

  return questions.length > 0 ? questions : fallbackQuestions(input);
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((word) => word.length > 2);
}

function heuristicEvaluation(
  question: GeneratedQuestion,
  answer: string
): AnswerEvaluation {
  const trimmed = answer.trim();
  const answerWords = words(trimmed);
  const uniqueWords = new Set(answerWords);
  const questionWords = new Set(words(question.prompt));
  const expectedWords = question.expectedPoints
    .flatMap((point) => words(point))
    .filter((word) => !questionWords.has(word));

  const covered = expectedWords.filter((word) => uniqueWords.has(word)).length;
  const coverage =
    expectedWords.length === 0 ? 0 : covered / expectedWords.length;

  const sentences = trimmed
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const averageSentenceLength =
    sentences.length === 0 ? 0 : answerWords.length / sentences.length;
  const fillerCount = (trimmed.match(/\b(um|uh|like|basically|stuff)\b/gi) ?? [])
    .length;

  const hasNumbers = /\d/.test(trimmed);
  const hasExamples = /\b(for example|for instance|in my last|at my previous|i built|i led)\b/i.test(
    trimmed
  );
  const hasTradeoffs = /\b(trade-?off|because|however|instead|alternative|risk)\b/i.test(
    trimmed
  );

  const technical = clampScore(
    35 + coverage * 45 + (hasNumbers ? 10 : 0) + (hasTradeoffs ? 10 : 0),
    20
  );

  const clarity = clampScore(
    45 +
      Math.min(sentences.length, 5) * 7 +
      (averageSentenceLength >= 6 && averageSentenceLength <= 28 ? 15 : 0) -
      fillerCount * 3,
    35
  );

  const depth = clampScore(
    25 +
      Math.min(trimmed.length / 900, 1) * 40 +
      (hasExamples ? 20 : 0) +
      (hasTradeoffs ? 15 : 0),
    25
  );

  const score = Math.round(
    technical * RUBRIC_WEIGHTS.technical +
      clarity * RUBRIC_WEIGHTS.clarity +
      depth * RUBRIC_WEIGHTS.depth
  );

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (coverage >= 0.5) strengths.push("Covers the core points the question asked for");
  if (hasExamples) strengths.push("Uses a concrete example");
  if (hasNumbers) strengths.push("Backs claims with measurable detail");
  if (sentences.length >= 2) strengths.push("Structured, readable answer");

  if (trimmed.length < 200) improvements.push("Expand with a specific example and outcome");
  if (coverage < 0.5) improvements.push("Address more of the key points in the question");
  if (!hasTradeoffs) improvements.push("Explain why you chose that approach and what you traded off");
  if (!hasNumbers) improvements.push("Quantify the impact where you can");
  if (fillerCount > 2) improvements.push("Reduce filler words; pause instead of filling");

  const feedback =
    score >= 80
      ? "Strong answer: specific, structured and well reasoned."
      : score >= 60
        ? "Solid answer with room to add depth and measurable outcomes."
        : "The answer needs more structure and concrete detail to be convincing.";

  return {
    technical,
    clarity,
    depth,
    score,
    feedback,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 4),
  };
}

export async function evaluateAnswer({
  question,
  answer,
}: {
  question: GeneratedQuestion;
  answer: string;
}): Promise<AnswerEvaluation> {
  if (answer.trim().length === 0) {
    return {
      technical: 0,
      clarity: 0,
      depth: 0,
      score: 0,
      feedback: "No answer was submitted.",
      strengths: [],
      improvements: ["Answer the question with a concrete example"],
    };
  }

  const parsed = await generateJson<unknown>({
    system:
      "You are a strict but fair interview evaluator. Return only valid JSON. " +
      "Scores are integers from 0 to 100.",
    prompt:
      "Evaluate this interview answer.\n\n" +
      `Question: ${question.prompt}\n` +
      `Expected points: ${question.expectedPoints.join("; ") || "(none)"}\n` +
      `Answer: ${answer.slice(0, 4000)}\n\n` +
      'Return {"technical":number,"clarity":number,"depth":number,' +
      '"feedback":string,"strengths":string[],"improvements":string[]}.',
    fallback: () => heuristicEvaluation(question, answer),
    maxTokens: 800,
  });

  const object = (parsed ?? {}) as Record<string, unknown>;
  const technical = clampScore(object.technical, 50);
  const clarity = clampScore(object.clarity, 50);
  const depth = clampScore(object.depth, 50);
  const score = Math.round(
    technical * RUBRIC_WEIGHTS.technical +
      clarity * RUBRIC_WEIGHTS.clarity +
      depth * RUBRIC_WEIGHTS.depth
  );

  return {
    technical,
    clarity,
    depth,
    score,
    feedback: cleanString(object.feedback, 500) || "Answer evaluated.",
    strengths: stringList(object.strengths, 4),
    improvements: stringList(object.improvements, 4),
  };
}

/**
 * Produces at most one follow-up per question, and only when the answer looks
 * thin or misses a key point. The local fallback keeps interviews useful with
 * no LLM key configured.
 */
export async function generateFollowUpQuestion({
  question,
  answer,
  existingFollowUps,
}: FollowUpQuestionInput): Promise<GeneratedQuestion | null> {
  if (existingFollowUps >= 3) return null;
  const trimmed = answer.trim();
  if (trimmed.length < 80) {
    return {
      prompt:
        "Can you make that more concrete? Walk me through the situation, what you specifically did, and the outcome.",
      category: question.category,
      expectedPoints: ["specific situation", "your actions", "measurable outcome"],
    };
  }

  const answerWords = new Set(words(trimmed));
  const missing = question.expectedPoints.filter(
    (point) => !words(point).some((word) => answerWords.has(word))
  );

  if (trimmed.length >= 700 && missing.length === 0) return null;

  const focus = missing[0] ?? "the trade-offs you considered";
  const fallback = (): GeneratedQuestion => ({
    prompt: `You touched on that briefly. Can you go deeper on ${focus} with a specific example from your experience?`,
    category: question.category,
    expectedPoints: [focus, "specific example", "result"],
  });

  const parsed = await generateJson<unknown>({
    system:
      "You are a senior interviewer asking one natural follow-up question. " +
      "Return only JSON, no markdown.",
    prompt:
      `Original question: ${question.prompt}\n` +
      `Candidate answer: ${trimmed.slice(0, 3000)}\n` +
      `Expected points: ${question.expectedPoints.join("; ") || "(none)"}\n` +
      `The answer may be missing: ${missing.join("; ") || "nothing obvious"}.\n\n` +
      'Return {"prompt":string,"category":string,"expectedPoints":string[]}. ' +
      "Ask one focused follow-up that probes the missing detail. Never invent facts.",
    fallback,
    maxTokens: 300,
  });

  const object = (parsed ?? {}) as Record<string, unknown>;
  const prompt = cleanString(object.prompt, 400);
  if (!prompt) return fallback();

  return {
    prompt,
    category: cleanString(object.category, 80) || question.category,
    expectedPoints: stringList(object.expectedPoints, 4),
  };
}

export async function summarizeInterview(
  input: InterviewSummaryInput
): Promise<string> {
  const categoryLine = input.categoryScores
    .map((entry) => `${entry.category}: ${entry.score}/100`)
    .join(", ");
  const fallback = [
    `You answered ${input.answered} of ${input.total} questions and scored ${input.overallScore}/100 for a ${input.targetRole} interview.`,
    input.categoryScores.length > 0
      ? `Category scores: ${categoryLine}.`
      : "",
    input.strengths[0] ? `Strongest signal: ${input.strengths[0].toLowerCase()}.` : "",
    input.improvements[0]
      ? `Next step: ${input.improvements[0].toLowerCase()}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const text = await generateText({
    system:
      "You are an interview coach. Write a concise, encouraging but honest " +
      "3-sentence summary of a mock interview. No markdown.",
    prompt:
      `Role: ${input.targetRole}. Score: ${input.overallScore}/100. ` +
      `Answered ${input.answered}/${input.total}. Categories: ${categoryLine || "n/a"}. ` +
      `Strengths: ${input.strengths.join("; ") || "n/a"}. ` +
      `Improvements: ${input.improvements.join("; ") || "n/a"}.`,
    maxTokens: 300,
    temperature: 0.5,
  });

  return text?.slice(0, 1200) || fallback;
}
