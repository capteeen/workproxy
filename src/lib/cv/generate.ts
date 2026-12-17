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

const NON_CHAT_MODEL_RE =
  /embed|guard|safety|retriever|clip|detector|translate|pii|calibration|whisper|tts|rerank|moderation|image|imagen|video|veo|lyria|genie|live|transcribe|omni|banana|aqa|bison|gecko|robotics/i;

export class GenerationError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "GenerationError";
    this.status = status;
  }
}

// Keep AI calls below the 60s route limit so there is time to render both files
// and record the credit after a successful generation.
const GENERATION_BUDGET_MS = 40_000;
const MODEL_TIMEOUT_MS = 15_000;
const CATALOG_TIMEOUT_MS = 4_000;

export const CV_AI_UNAVAILABLE = "The CV writing service is temporarily unavailable. Your CV credit was not used. Please try again.";

function providerFor(backend: ResolvedCvBackend): string {
  return backend.label.replace(/-\d+$/, "");
}

function preferProviderFallbacks(backends: ResolvedCvBackend[]): ResolvedCvBackend[] {
  const seen = new Set<string>();
  const first: ResolvedCvBackend[] = [];
  const alternatives: ResolvedCvBackend[] = [];
  for (const backend of backends) {
    const provider = providerFor(backend);
    (seen.has(provider) ? alternatives : first).push(backend);
    seen.add(provider);
  }
  return [...first, ...alternatives];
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

async function discoverLiveChatModels(
  baseUrl: string,
  apiKey: string,
  alreadyTried: Set<string>,
  signal: AbortSignal,
): Promise<string[]> {
  const url = `${baseUrl.replace(/\/+$/, "")}/models`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal,
    });
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: Array<{ id?: string }> };
    const all = (body.data ?? [])
      .map((item) => (item.id ?? "").replace(/^models\//, ""))
      .filter((id) => id.length > 0 && !alreadyTried.has(id) && !NON_CHAT_MODEL_RE.test(id));
    if (baseUrl.includes("openrouter.ai")) {
      return all.filter((id) => id.endsWith(":free")).slice(0, 2);
    }
    // Prefer fast flash / lightning / instruct / large chat models first
    const scored = all.sort((a, b) => {
      const rank = (id: string) =>
        /flash|lightning|mistral-large|gemma|instruct|kimi|nemotron/i.test(id) ? 0 : 1;
      return rank(a) - rank(b);
    });
    return scored.slice(0, 2);
  } catch {
    return [];
  }
}

async function runOpenAiCompatible(
  backend: Extract<ResolvedCvBackend, { kind: "openai-compatible" }>,
  prompt: string,
  signal: AbortSignal,
): Promise<ModelCopy> {
  const endpoint = `${backend.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const isGemini = backend.baseUrl.includes("generativelanguage.googleapis.com");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${backend.apiKey}`,
  };
  if (backend.baseUrl.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = "https://www.workproxy.fun";
    headers["X-Title"] = "Work Proxy CV Maker";
  }

  const requestBody: Record<string, unknown> = {
    model: backend.model,
    temperature: 0.2,
    max_tokens: isGemini ? 8192 : 4096,
    messages: [
      { role: "system", content: `${SYSTEM_PROMPT}\n\n${JSON_SCHEMA_INSTRUCTION}` },
      { role: "user", content: prompt },
    ],
  };
  if (isGemini) {
    requestBody.reasoning_effort = "low";
    requestBody.response_format = { type: "json_object" };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    // Do not read or forward upstream error bodies; they may echo sensitive input.
    void response.body?.cancel().catch(() => undefined);
    throw new GenerationError("Provider rejected the generation request.", response.status);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new GenerationError("Provider returned no final answer.");
  }
  return extractModelJson(content);
}

async function runAnthropic(
  backend: Extract<ResolvedCvBackend, { kind: "anthropic" }>,
  prompt: string,
  signal: AbortSignal,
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
    maxRetries: 0,
    abortSignal: signal,
    output: Output.object({ schema: copySchema }),
  });
  if (!result.output) throw new GenerationError("The model returned no CV.");
  return result.output;
}

export async function generateCopy(
  input: CvRequest,
  { backends = resolveCvBackends(), budgetMs = GENERATION_BUDGET_MS } = {},
): Promise<{ copy: ModelCopy; model: string }> {
  if (!backends.length) throw new GenerationError(CV_AI_UNAVAILABLE);

  const prompt = buildPrompt(input);
  const deadline = AbortSignal.timeout(budgetMs);
  const attempts: { provider: string; outcome: number | string }[] = [];
  const tried = new Map<string, Set<string>>();
  const unavailableModels = new Set<string>();
  const unauthorizedProviders = new Set<string>();

  async function attempt(backend: ResolvedCvBackend, provider: string): Promise<ModelCopy | null> {
    if (deadline.aborted) return null;
    const signal = AbortSignal.any([deadline, AbortSignal.timeout(MODEL_TIMEOUT_MS)]);
    try {
      return backend.kind === "anthropic"
        ? await runAnthropic(backend, prompt, signal)
        : await runOpenAiCompatible(backend, prompt, signal);
    } catch (error) {
      const status = error instanceof GenerationError
        ? error.status
        : (error as { statusCode?: unknown } | null)?.statusCode;
      if (status === 401 || status === 403) unauthorizedProviders.add(provider);
      if (status === 404 || status === 410) unavailableModels.add(provider);
      attempts.push({ provider, outcome: signal.aborted ? "timeout" : typeof status === "number" ? status : "invalid-response-or-network" });
      return null;
    }
  }

  for (const backend of preferProviderFallbacks(backends)) {
    if (deadline.aborted) break;
    const provider = providerFor(backend);
    if (unauthorizedProviders.has(provider)) continue;
    const providerModels = tried.get(provider) ?? new Set<string>();
    tried.set(provider, providerModels);
    providerModels.add(backend.model);
    const copy = await attempt(backend, provider);
    if (copy) return { copy, model: `${backend.label}:${backend.model}` };

    if (
      backend.kind === "openai-compatible" &&
      backend.allowCatalogFallback &&
      unavailableModels.has(provider) &&
      !unauthorizedProviders.has(provider) &&
      !deadline.aborted
    ) {
      const catalogSignal = AbortSignal.any([deadline, AbortSignal.timeout(CATALOG_TIMEOUT_MS)]);
      const discovered = await discoverLiveChatModels(backend.baseUrl, backend.apiKey, providerModels, catalogSignal);
      for (const model of new Set(discovered)) {
        if (deadline.aborted || unauthorizedProviders.has(provider)) break;
        const discoveredCopy = await attempt({ ...backend, model }, provider);
        if (discoveredCopy) return { copy: discoveredCopy, model: `${provider}:${model}` };
      }
    }
  }

  console.warn("CV generation providers failed", { timedOut: deadline.aborted, attempts });
  throw new GenerationError(CV_AI_UNAVAILABLE);
}
