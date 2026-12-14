import type {
  ParsedEducation,
  ParsedExperience,
  ParsedResume,
} from "@team-sync/types";
import { generateJson } from "./llm";

const KNOWN_SKILLS = [
  "javascript", "typescript", "react", "next.js", "vue", "angular", "svelte",
  "node.js", "express", "nestjs", "python", "django", "flask", "fastapi",
  "java", "spring", "kotlin", "go", "rust", "c++", "c#", ".net", "php",
  "laravel", "ruby", "rails", "sql", "postgresql", "mysql", "mongodb", "redis",
  "elasticsearch", "docker", "kubernetes", "aws", "azure", "gcp", "terraform",
  "graphql", "rest", "grpc", "git", "ci/cd", "linux", "tailwind", "css",
  "html", "prisma", "bullmq", "kafka", "rabbitmq", "tensorflow", "pytorch",
  "machine learning", "nlp", "llm", "data analysis", "pandas", "numpy",
  "figma", "jest", "vitest", "playwright", "cypress", "agile", "scrum",
];

const ROLE_WORDS =
  /engineer|developer|manager|designer|analyst|scientist|architect|consultant|intern|lead|director|specialist/i;
const DEGREE_WORDS = /bachelor|master|phd|doctorate|mba|b\.?sc|m\.?sc|b\.?tech|m\.?tech/i;
const DATE_RANGE =
  /((?:19|20)\d{2}(?:[-/]\d{1,2})?)\s*(?:-|–|—|to)\s*((?:19|20)\d{2}(?:[-/]\d{1,2})?|present|current)/i;

const SKILL_LABELS: Record<string, string> = {
  "next.js": "Next.js",
  "node.js": "Node.js",
  "vue": "Vue",
  "nestjs": "NestJS",
  "typescript": "TypeScript",
  "javascript": "JavaScript",
  "postgresql": "PostgreSQL",
  "mysql": "MySQL",
  "mongodb": "MongoDB",
  "graphql": "GraphQL",
  "rest": "REST",
  "grpc": "gRPC",
  "php": "PHP",
  "html": "HTML",
  "css": "CSS",
  "sql": "SQL",
  "aws": "AWS",
  "gcp": "GCP",
  "nlp": "NLP",
  "llm": "LLM",
  "ci/cd": "CI/CD",
  "c++": "C++",
  "c#": "C#",
  ".net": ".NET",
  "ruby on rails": "Ruby on Rails",
  "machine learning": "Machine Learning",
};

function formatSkill(value: string): string {
  const trimmed = value.trim();
  const known = SKILL_LABELS[trimmed.toLowerCase()];
  if (known) return known;

  return trimmed
    .split(/\s+/)
    .map((word) =>
      word.length === 0
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}


function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalize(parsed: unknown): ParsedResume {
  const object = (parsed ?? {}) as Record<string, unknown>;

  const skills = Array.isArray(object.skills)
    ? [
        ...new Map(
          object.skills
            .filter((skill): skill is string => typeof skill === "string")
            .map((skill) => formatSkill(skill).slice(0, 40))
            .filter(Boolean)
            .map((skill) => [skill.toLowerCase(), skill] as const)
        ).values(),
      ].slice(0, 30)
    : [];

  const experience = Array.isArray(object.experience)
    ? object.experience
        .map((item) => {
          const entry = (item ?? {}) as Record<string, unknown>;
          return {
            company: clean(entry.company, 120),
            title: clean(entry.title, 120),
            startDate: clean(entry.startDate, 20) || null,
            endDate: clean(entry.endDate, 20) || null,
            description: clean(entry.description, 1000),
          };
        })
        .filter((entry) => entry.title || entry.company)
        .slice(0, 12)
    : [];

  const education = Array.isArray(object.education)
    ? object.education
        .map((item) => {
          const entry = (item ?? {}) as Record<string, unknown>;
          return {
            institution: clean(entry.institution, 160),
            degree: clean(entry.degree, 120),
            fieldOfStudy: clean(entry.fieldOfStudy, 120) || null,
            startDate: clean(entry.startDate, 20) || null,
            endDate: clean(entry.endDate, 20) || null,
          };
        })
        .filter((entry) => entry.institution || entry.degree)
        .slice(0, 8)
    : [];

  return {
    summary: clean(object.summary, 600),
    skills,
    experience,
    education,
  };
}

function heuristicResume(text: string): ParsedResume {
  const lower = text.toLowerCase();
  const skills = KNOWN_SKILLS.filter((skill) =>
    new RegExp(`(^|[^a-z0-9])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i").test(
      lower
    )
  ).slice(0, 30).map(formatSkill);

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0);

  const experience: ParsedExperience[] = [];
  const education: ParsedEducation[] = [];

  for (const line of lines) {
    const dates = DATE_RANGE.exec(line);

    // Degrees often contain words like "Engineering"; classify them before
    // trying to read the line as a job so they never become fake roles.
    if (DEGREE_WORDS.test(line) && education.length < 3) {
      const withoutDates = line
        .replace(DATE_RANGE, "")
        .replace(/\s{2,}/g, " ")
        .trim();
      const [degreePart, ...rest] = withoutDates
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);

      let degree = degreePart ?? "Degree";
      let institution = rest.join(", ");

      if (!institution) {
        const atSplit = withoutDates.split(/\s+(?:at|@)\s+/i);
        if (atSplit.length > 1) {
          degree = (atSplit[0] ?? withoutDates).trim();
          institution = atSplit.slice(1).join(" at ").trim();
        }
      }

      const degreeWord = DEGREE_WORDS.exec(degree)?.[0] ?? "";
      const fieldOfStudy = degreeWord
        ? degree
            .slice(degree.indexOf(degreeWord) + degreeWord.length)
            .replace(/^(?:of|in)\s+/i, "")
            .trim()
        : "";

      education.push({
        institution: (institution || "Unknown institution").slice(0, 160),
        degree: degree.slice(0, 120),
        fieldOfStudy: fieldOfStudy ? fieldOfStudy.slice(0, 120) : null,
        startDate: dates?.[1] ?? null,
        endDate: /present|current/i.test(dates?.[2] ?? "")
          ? null
          : (dates?.[2] ?? null),
      });
      continue;
    }

    if (dates && ROLE_WORDS.test(line) && experience.length < 5) {
      const withoutDates = line.replace(DATE_RANGE, "").replace(/\s{2,}/g, " ").trim();
      const separator = /\s+(?:at|@|\||—|–|-)\s+/i;
      const parts = withoutDates.split(separator).map((part) => part.trim());
      const title = parts[0] ?? withoutDates;
      const company = parts[1] ?? "";

      experience.push({
        company: company.slice(0, 120),
        title: title.slice(0, 120),
        startDate: dates[1] ?? null,
        endDate: /present|current/i.test(dates[2] ?? "") ? null : (dates[2] ?? null),
        description: "",
      });
    }
  }

  const summary = lines
    .filter((line) => !/@|https?:\/\//i.test(line))
    .join(" ")
    .slice(0, 400);

  return { summary, skills, experience, education };
}

export async function parseResumeText(text: string): Promise<ParsedResume> {
  const compact = text.slice(0, 14_000);

  const parsed = await generateJson<unknown>({
    system:
      "You are an expert resume parser. Return only valid JSON, no markdown. " +
      "Never invent facts: use empty strings or arrays when information is absent.",
    prompt:
      "Extract this resume into JSON with exactly these keys: " +
      `"summary" (string, max 600 chars), "skills" (string[]), ` +
      `"experience" (array of {company,title,startDate,endDate,description}), ` +
      `"education" (array of {institution,degree,fieldOfStudy,startDate,endDate}). ` +
      "Dates should be YYYY or YYYY-MM. Use null for unknown dates.\n\n" +
      compact,
    fallback: () => heuristicResume(text),
  });

  return normalize(parsed);
}
