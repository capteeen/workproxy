import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText, Output } from "ai";
import { z } from "zod";
import { resolveCvBackends, type ResolvedCvBackend } from "./models";
import { SYSTEM_PROMPT, buildPrompt } from "./prompt";
import type { CvRequest, ModelCopy } from "./types";

const copySchema = z.object({
  headline: z.string(),
  summary: z.string(),
  highlights: z.array(z.string()),
  fieldExpertise: z.string(),
  jobs: z.array(z.object({
    id: z.string(),
    bullets: z.array(z.string()),
  })),
  practiceBullets: z.array(z.string()),
  suggestedRoleTitle: z.string(),
  suggestedRoleBullets: z.array(z.string()),
});

const JSON_SCHEMA_INSTRUCTION = [
  "Return ONLY a single valid JSON object with these exact keys (no markdown fences, no commentary):",
  "{",
  '  "headline": "string",',
  '  "summary": "string",',
  '  "highlights": ["string"],',
  '  "fieldExpertise": "string",',
  '  "jobs": [{ "id": "job-1", "bullets": ["string"] }],',
  '  "practiceBullets": ["string"],',
  '  "suggestedRoleTitle": "string",',
  '  "suggestedRoleBullets": ["string"]',
  "}",
].join("\n");

export class GenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GenerationError";
  }
}

function safeMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : "Generation failed";
  return text
    .replace(/(?:sk|nvapi|gsk|AIza)[a-zA-Z0-9_-]+/g, "[key]")
    .slice(0, 300);
}

/** Strips <think>...</think> blocks and markdown code fences, then extracts the JSON object. */
export function extractModelJson(rawText: string): ModelCopy {
  const withoutThink = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const withoutFence = withoutThink
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = withoutFence.indexOf("{");
  const lastBrace = withoutFence.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new GenerationError("The model response did not contain a valid JSON object.");
  }

  const slice = withoutFence.slice(firstBrace, lastBrace + 1);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(slice) as Record<string, unknown>;
  } catch {
    throw new GenerationError("The model returned malformed JSON.");
  }

  const normalized = {
    headline: typeof parsed.headline === "string" ? parsed.headline : "",
    summary: typeof parsed.summary === "string" ? parsed.summary : "",
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights.filter((x): x is string => typeof x === "string") : [],
    fieldExpertise: typeof parsed.fieldExpertise === "string" ? parsed.fieldExpertise : "",
    jobs: Array.isArray(parsed.jobs)
      ? parsed.jobs
          .filter((item): item is { id?: unknown; bullets?: unknown } => Boolean(item && typeof item === "object"))
          .map((item) => ({
            id: typeof item.id === "string" ? item.id : "",
            bullets: Array.isArray(item.bullets) ? item.bullets.filter((b): b is string => typeof b === "string") : [],
          }))
      : [],
    practiceBullets: Array.isArray(parsed.practiceBullets)
      ? parsed.practiceBullets.filter((x): x is string => typeof x === "string")
      : [],
    suggestedRoleTitle: typeof parsed.suggestedRoleTitle === "string" ? parsed.suggestedRoleTitle : "",
    suggestedRoleBullets: Array.isArray(parsed.suggestedRoleBullets)
      ? parsed.suggestedRoleBullets.filter((x): x is string => typeof x === "string")
      : [],
  };

  return copySchema.parse(normalized);
}

async function runOpenAiCompatible(
  backend: Extract<ResolvedCvBackend, { kind: "openai-compatible" }>,
  prompt: string,
): Promise<ModelCopy> {
  const endpoint = `${backend.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${backend.apiKey}`,
  };
  if (backend.baseUrl.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = "https://www.workproxy.fun";
    headers["X-Title"] = "Work Proxy CV Maker";
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: backend.model,
        temperature: 0.2,
        max_tokens: 3200,
        messages: [
          { role: "system", content: `${SYSTEM_PROMPT}\n\n${JSON_SCHEMA_INSTRUCTION}` },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new GenerationError(`${backend.label} HTTP ${response.status}: ${detail.slice(0, 160)}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") {
      throw new GenerationError(`${backend.label} returned an empty completion.`);
    }
    return extractModelJson(content);
  } finally {
    clearTimeout(timeout);
  }
}

async function runAnthropic(
  backend: Extract<ResolvedCvBackend, { kind: "anthropic" }>,
  prompt: string,
): Promise<ModelCopy> {
  const client = createAnthropic({
    apiKey: backend.apiKey,
    ...(backend.baseUrl ? { baseURL: backend.baseUrl } : {}),
  });
  const result = await generateText({
    model: client(backend.model),
    system: SYSTEM_PROMPT,
    prompt,
    temperature: 0.2,
    maxOutputTokens: 3500,
    maxRetries: 1,
    output: Output.object({ schema: copySchema }),
  });
  if (!result.output) throw new GenerationError("The model returned no CV.");
  return result.output;
}

export async function generateCopy(input: CvRequest): Promise<{ copy: ModelCopy; model: string }> {
  const backends = resolveCvBackends();
  if (!backends.length) {
    throw new GenerationError("CV generation is not configured yet.");
  }

  const prompt = buildPrompt(input);
  const errors: string[] = [];

  for (const backend of backends) {
    try {
      const copy = backend.kind === "anthropic"
        ? await runAnthropic(backend, prompt)
        : await runOpenAiCompatible(backend, prompt);
      return { copy, model: `${backend.label}:${backend.model}` };
    } catch (error) {
      errors.push(safeMessage(error));
    }
  }

  throw new GenerationError(`Generation failed. Nothing was invented in its place. ${errors.join(" | ")}`);
}
