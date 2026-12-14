import { evaluateInterviewSession } from "@team-sync/interviews";

/**
 * Scores every stored answer against the rubric and writes the aggregate
 * report. The API falls back to the same function when Redis is unavailable.
 */
export async function evaluateInterviewJob(interviewId: string) {
  return evaluateInterviewSession(interviewId);
}
