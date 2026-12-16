/**
 * CV generation providers and models.
 *
 * Supports the exact free providers used by free-claude-code directly from
 * Vercel serverless routes (no separate localhost Python proxy needed), plus
 * standard OpenAI, Anthropic, or any custom OpenAI/Anthropic base URL:
 *
 * - NVIDIA_NIM_API_KEY (or NVIDIA_API_KEY) -> https://integrate.api.nvidia.com/v1 (40 req/min free)
 * - GROQ_API_KEY       -> https://api.groq.com/openai/v1 (free tier)
 * - GEMINI_API_KEY     -> https://generativelanguage.googleapis.com/v1beta/openai (free tier)
 * - OPENROUTER_API_KEY -> https://openrouter.ai/api/v1 (free :free models)
 * - OPENAI_API_KEY     -> https://api.openai.com/v1 (or OPENAI_BASE_URL / CV_API_BASE_URL)
 * - ANTHROPIC_API_KEY  -> Anthropic Messages API (or ANTHROPIC_BASE_URL)
 */

export type CvProviderKey =
  | "NVIDIA_NIM_API_KEY"
  | "NVIDIA_API_KEY"
  | "GROQ_API_KEY"
  | "GEMINI_API_KEY"
  | "OPENROUTER_API_KEY"
  | "OPENAI_API_KEY"
  | "ANTHROPIC_API_KEY";

export type ResolvedCvBackend =
  | {
      kind: "openai-compatible";
      label: string;
      baseUrl: string;
      apiKey: string;
      model: string;
      allowCatalogFallback?: boolean;
    }
  | {
      kind: "anthropic";
      label: string;
      baseUrl?: string;
      apiKey: string;
      model: string;
    };

export const CV_MODELS = {
  nvidia: [
    "mistralai/mistral-large-4-1t-a52b",
    "nvidia/nemotron-3.5-lightning-30b-a3b",
    "z-ai/glm-5.3-flash",
    "minimaxai/minimax-m3.1-flash",
    "google/gemma-3-12b-it",
  ],
  groq: ["llama-3.3-70b-versatile"],
  gemini: [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-4-hydrogen",
    "gemini-2.5-flash-lite",
  ],
  openrouter: [
    "google/gemma-4-31b-it:free",
    "nvidia/nemotron-3.5-lightning:free",
  ],
  openai: ["gpt-4o-mini"],
  anthropic: "claude-haiku-4-5",
};

export function readEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function readServerKey(name: CvProviderKey): string | undefined {
  return readEnv(name);
}

export function resolveCvBackends(): ResolvedCvBackend[] {
  const overrideModel = readEnv("CV_MODEL");
  const overrideBase = readEnv("CV_API_BASE_URL");
  const list: ResolvedCvBackend[] = [];

  const nvidiaKey = readServerKey("NVIDIA_NIM_API_KEY") ?? readServerKey("NVIDIA_API_KEY");
  if (nvidiaKey) {
    const baseUrl = overrideBase ?? "https://integrate.api.nvidia.com/v1";
    const models = overrideModel ? [overrideModel] : CV_MODELS.nvidia;
    models.forEach((model, idx) => {
      list.push({
        kind: "openai-compatible",
        label: idx === 0 ? "nvidia-nim" : `nvidia-nim-${idx + 1}`,
        baseUrl,
        apiKey: nvidiaKey,
        model,
        allowCatalogFallback: idx === models.length - 1,
      });
    });
  }

  const groqKey = readServerKey("GROQ_API_KEY");
  if (groqKey) {
    const baseUrl = overrideBase ?? "https://api.groq.com/openai/v1";
    const models = overrideModel ? [overrideModel] : CV_MODELS.groq;
    models.forEach((model) => {
      list.push({
        kind: "openai-compatible",
        label: "groq",
        baseUrl,
        apiKey: groqKey,
        model,
        allowCatalogFallback: true,
      });
    });
  }

  const geminiKey = readServerKey("GEMINI_API_KEY");
  if (geminiKey) {
    const baseUrl = overrideBase ?? "https://generativelanguage.googleapis.com/v1beta/openai";
    const models = overrideModel ? [overrideModel] : CV_MODELS.gemini;
    models.forEach((model, idx) => {
      list.push({
        kind: "openai-compatible",
        label: idx === 0 ? "gemini" : `gemini-${idx + 1}`,
        baseUrl,
        apiKey: geminiKey,
        model,
        allowCatalogFallback: idx === models.length - 1,
      });
    });
  }

  const openrouterKey = readServerKey("OPENROUTER_API_KEY");
  if (openrouterKey) {
    const baseUrl = overrideBase ?? "https://openrouter.ai/api/v1";
    const models = overrideModel ? [overrideModel] : CV_MODELS.openrouter;
    models.forEach((model, idx) => {
      list.push({
        kind: "openai-compatible",
        label: idx === 0 ? "openrouter" : `openrouter-${idx + 1}`,
        baseUrl,
        apiKey: openrouterKey,
        model,
        allowCatalogFallback: idx === models.length - 1,
      });
    });
  }

  const openaiKey = readServerKey("OPENAI_API_KEY");
  if (openaiKey) {
    const baseUrl = overrideBase ?? readEnv("OPENAI_BASE_URL") ?? "https://api.openai.com/v1";
    const models = overrideModel ? [overrideModel] : CV_MODELS.openai;
    models.forEach((model) => {
      list.push({
        kind: "openai-compatible",
        label: "openai",
        baseUrl,
        apiKey: openaiKey,
        model,
      });
    });
  }

  const anthropicKey = readServerKey("ANTHROPIC_API_KEY");
  if (anthropicKey) {
    list.push({
      kind: "anthropic",
      label: "anthropic",
      baseUrl: readEnv("ANTHROPIC_BASE_URL"),
      apiKey: anthropicKey,
      model: overrideModel ?? CV_MODELS.anthropic,
    });
  }

  return list;
}

export function generationConfigured(): boolean {
  return resolveCvBackends().length > 0;
}

export const NOT_CONFIGURED_MESSAGE =
  "CV generation is not configured yet. Upload, text extraction, and the form still work. Add NVIDIA_NIM_API_KEY (free), GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY on the server to generate a CV. Nothing was invented in its place.";
