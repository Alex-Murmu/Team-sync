import { describe, expect, it } from "vitest";
import {
  EMBEDDING_DIMENSIONS,
  cosineSimilarity,
  embedText,
  splitIntoChunks,
} from "./index";
import { evaluateAnswer, generateInterviewQuestions } from "./interview";
import { parseResumeText } from "./resume";

describe("embeddings", () => {
  it("is deterministic and always the pgvector dimension", () => {
    const first = embedText("TypeScript PostgreSQL React");
    const second = embedText("TypeScript PostgreSQL React");

    expect(first).toHaveLength(EMBEDDING_DIMENSIONS);
    expect(first).toEqual(second);
    expect(first.some((value) => value !== 0)).toBe(true);
  });

  it("scores related text higher than unrelated text", () => {
    const query = embedText("postgres database performance");

    const related = cosineSimilarity(
      query,
      embedText("postgres query performance tuning")
    );
    const unrelated = cosineSimilarity(
      query,
      embedText("wedding photography and floral arrangements")
    );

    expect(related).toBeGreaterThan(unrelated);
  });
});

describe("splitIntoChunks", () => {
  it("returns overlapping chunks that cover the whole text", () => {
    const text = "a".repeat(1000) + "b".repeat(1000);
    const chunks = splitIntoChunks(text, { size: 500, overlap: 100 });

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(500);
    }
    expect(chunks.join("")).toContain("b".repeat(1000));
    expect(chunks[0]?.slice(-100)).toBe(chunks[1]?.slice(0, 100));
  });
});

describe("resume parsing fallback", () => {
  it("extracts skills, roles and education without an LLM", async () => {
    const parsed = await parseResumeText(
      [
        "Jane Doe",
        "Senior backend engineer with six years of experience.",
        "EXPERIENCE",
        "Senior Backend Engineer at Acme 2021-03 - Present",
        "Built Node.js and PostgreSQL services used by millions.",
        "EDUCATION",
        "BSc Computer Science, TU Berlin 2015-09 - 2019-06",
        "SKILLS",
        "TypeScript, Node.js, PostgreSQL, Docker, AWS",
      ].join("\n")
    );

    expect(parsed.skills).toEqual(
      expect.arrayContaining(["TypeScript", "Node.js", "PostgreSQL", "Docker"])
    );
    expect(parsed.experience[0]).toMatchObject({
      title: "Senior Backend Engineer",
      company: "Acme",
      startDate: "2021-03",
      endDate: null,
    });
    expect(parsed.education[0]).toMatchObject({
      institution: "TU Berlin",
      degree: "BSc Computer Science",
      fieldOfStudy: "Computer Science",
      startDate: "2015-09",
      endDate: "2019-06",
    });
    expect(parsed.summary.length).toBeGreaterThan(0);
  });
});

describe("interview fallbacks", () => {
  it("generates the requested number of questions", async () => {
    const questions = await generateInterviewQuestions({
      targetRole: "Backend engineer",
      difficulty: "MEDIUM",
      techStack: ["TypeScript", "PostgreSQL"],
      contextChunks: [],
      count: 6,
    });

    expect(questions).toHaveLength(6);
    expect(questions.every((question) => question.prompt.length > 0)).toBe(true);
    expect(questions.some((question) => question.category.startsWith("Technical"))).toBe(
      true
    );
  });

  it("gives an empty answer a zero score", async () => {
    const evaluation = await evaluateAnswer({
      question: {
        prompt: "Tell me about a project.",
        category: "General",
        expectedPoints: ["context", "result"],
      },
      answer: "   ",
    });

    expect(evaluation.score).toBe(0);
    expect(evaluation.feedback).toMatch(/no answer/i);
  });

  it("rewards concrete, structured answers", async () => {
    const evaluation = await evaluateAnswer({
      question: {
        prompt: "Tell me about a project.",
        category: "General",
        expectedPoints: ["problem", "trade-offs", "result"],
      },
      answer:
        "At my previous company I built a billing service. The problem was " +
        "duplicate charges during retries. I chose idempotency keys because " +
        "they were safer than a lock, and the trade-off was extra storage. " +
        "As a result, duplicate charges dropped by 98% in the first month.",
    });

    expect(evaluation.score).toBeGreaterThan(60);
    expect(evaluation.strengths.length).toBeGreaterThan(0);
  });
});
