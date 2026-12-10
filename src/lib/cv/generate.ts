import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";
import { CV_MODELS, readServerKey } from "./models";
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

export class GenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GenerationError";
  }
}

function safeMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : "Generation failed";
  return text.replace(/sk-[a-zA-Z0-9_-]+/g, "[key]").slice(0, 300);
}

async function run(provider: "openai" | "anthropic", prompt: string): Promise<ModelCopy> {
  const model = provider === "openai"
    ? createOpenAI({ apiKey: readServerKey("OPENAI_API_KEY") })(CV_MODELS.primary.model)
    : createAnthropic({ apiKey: readServerKey("ANTHROPIC_API_KEY") })(CV_MODELS.fallback.model);
  const result = await generateText({
    model,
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
  const prompt = buildPrompt(input);
  const errors: string[] = [];
  if (readServerKey("OPENAI_API_KEY")) {
    try {
      return { copy: await run("openai", prompt), model: CV_MODELS.primary.model };
    } catch (error) {
      errors.push(safeMessage(error));
    }
  }
  if (readServerKey("ANTHROPIC_API_KEY")) {
    try {
      return { copy: await run("anthropic", prompt), model: CV_MODELS.fallback.model };
    } catch (error) {
      errors.push(safeMessage(error));
    }
  }
  if (!errors.length) {
    throw new GenerationError("CV generation is not configured yet.");
  }
  throw new GenerationError(`Generation failed. Nothing was invented in its place. ${errors.join(" ")}`);
}
