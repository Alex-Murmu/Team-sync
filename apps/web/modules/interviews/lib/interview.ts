import type {
  InterviewDifficulty,
  InterviewSessionDetail,
  InterviewStatus,
  JsonSerialized,
} from "@team-sync/types";

export const DIFFICULTY_LABEL: Record<InterviewDifficulty, string> = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

export const STATUS_LABEL: Record<InterviewStatus, string> = {
  DRAFT: "Draft",
  IN_PROGRESS: "In progress",
  EVALUATING: "Scoring",
  EVALUATED: "Report ready",
  FAILED: "Needs retry",
};

export const STATUS_VARIANT: Record<
  InterviewStatus,
  "secondary" | "warning" | "success" | "destructive" | "outline"
> = {
  DRAFT: "outline",
  IN_PROGRESS: "warning",
  EVALUATING: "warning",
  EVALUATED: "success",
  FAILED: "destructive",
};

export function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: Date | string | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value: Date | string | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";

  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function scoreLabel(score: number | null): string {
  if (score === null) return "Not scored";
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Strong";
  if (score >= 55) return "Developing";
  return "Needs practice";
}

export function categoryScores(
  questions: JsonSerialized<InterviewSessionDetail>["questions"]
): Array<{ category: string; score: number; count: number }> {
  const buckets = new Map<string, number[]>();

  for (const question of questions) {
    if (question.score === null) continue;
    const bucket = buckets.get(question.category) ?? [];
    bucket.push(question.score);
    buckets.set(question.category, bucket);
  }

  return [...buckets.entries()].map(([category, scores]) => ({
    category,
    score: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
    count: scores.length,
  }));
}
