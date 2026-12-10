/**
 * CV generation models. Names stay here so the route and the prompt
 * do not hard-code a provider string of their own.
 *
 * Keys are read at request time from the server environment:
 * OPENAI_API_KEY, ANTHROPIC_API_KEY.
 */
export const CV_MODELS = {
  primary: { provider: "openai" as const, model: "gpt-6-luna" },
  fallback: { provider: "anthropic" as const, model: "claude-haiku-5-5" },
};

export function readServerKey(name: "OPENAI_API_KEY" | "ANTHROPIC_API_KEY"): string | undefined {
  const value = process.env[name];
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function generationConfigured(): boolean {
  return Boolean(readServerKey("OPENAI_API_KEY") || readServerKey("ANTHROPIC_API_KEY"));
}

export const NOT_CONFIGURED_MESSAGE =
  "CV generation is not configured yet. Upload, text extraction, and the form still work. Add OPENAI_API_KEY or ANTHROPIC_API_KEY on the server to generate a CV. Nothing was invented in its place.";
