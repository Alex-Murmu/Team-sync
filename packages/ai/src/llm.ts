import { env } from "@team-sync/config";
import type { ChatMessage } from "@team-sync/types";

function baseUrl(): string | null {
  const value = env.LLM_BASE_URL?.trim();
  return value ? value.replace(/\/+$/, "") : null;
}

export function isLlmConfigured(): boolean {
  return baseUrl() !== null;
}

/**
 * OpenAI-compatible chat completion. Works with OpenAI, OpenRouter, Groq,
 * Ollama, vLLM and anything else exposing `/chat/completions`.
 */
export async function generateText({
  system,
  prompt,
  maxTokens = 1200,
  temperature = 0.4,
}: {
  system: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<string | null> {
  const url = baseUrl();
  if (!url) return null;

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "user", content: prompt },
  ];

  try {
    const response = await fetch(`${url}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.LLM_API_KEY?.trim()
          ? { Authorization: `Bearer ${env.LLM_API_KEY.trim()}` }
          : {}),
      },
      body: JSON.stringify({
        model: env.LLM_MODEL,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(env.LLM_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(
        `[ai] LLM responded ${response.status}: ${await response
          .text()
          .catch(() => "")}`
      );
      return null;
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return payload.choices?.[0]?.message?.content?.trim() ?? null;
  } catch (error) {
    console.error(
      "[ai] LLM request failed:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}

function extractJson(text: string): unknown {
  const withoutFences = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstObject = withoutFences.indexOf("{");
  const firstArray = withoutFences.indexOf("[");
  const starts = [firstObject, firstArray].filter((index) => index >= 0);
  const start = starts.length > 0 ? Math.min(...starts) : -1;
  if (start === -1) throw new Error("No JSON found in LLM response");

  const end = Math.max(
    withoutFences.lastIndexOf("}"),
    withoutFences.lastIndexOf("]")
  );
  if (end <= start) throw new Error("Incomplete JSON in LLM response");

  return JSON.parse(withoutFences.slice(start, end + 1));
}

/**
 * Asks the configured LLM for JSON, but always has a local answer. When no
 * provider is configured (the default), the fallback runs immediately.
 */
export async function generateJson<T>({
  system,
  prompt,
  fallback,
  maxTokens = 1200,
}: {
  system: string;
  prompt: string;
  fallback: () => T | Promise<T>;
  maxTokens?: number;
}): Promise<T> {
  if (!isLlmConfigured()) return fallback();

  const text = await generateText({ system, prompt, maxTokens });
  if (!text) return fallback();

  try {
    return extractJson(text) as T;
  } catch (error) {
    console.error(
      "[ai] could not parse LLM JSON, using fallback:",
      error instanceof Error ? error.message : error
    );
    return fallback();
  }
}
