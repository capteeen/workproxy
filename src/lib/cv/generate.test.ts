import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import { assembleCv } from "./assemble";
import { CV_AI_UNAVAILABLE, generateCopy } from "./generate";
import type { ResolvedCvBackend } from "./models";
import { renderDocx } from "./render-docx";
import { renderPdf } from "./render-pdf";
import { parseRequest, requestProblems } from "./schema";

const input = parseRequest({
  rawText: "Jamie Example\nSkills: Documentation, quality review",
  contact: { name: "Jamie Example", phone: "", email: "", linkedin: "", city: "", region: "", country: "" },
  jobs: [],
  education: [],
  skills: ["Documentation", "Quality review"],
  practiceNotes: [],
  practiceInclude: false,
  claims: [],
  mode: "job",
  jobDescription: "Documentation reviewer",
  platform: "",
  otherPlatform: "",
  platformWork: { selected: false, role: "", startMonth: "", startYear: "", endMonth: "", endYear: "", current: false },
  coursesEarned: [],
  coursesPlan: [],
  english: "",
  tools: [],
  remote: { computer: false, webcam: false, headset: false, internet: false },
  gaps: [],
  field: "general",
  includeTargetPreview: false,
  rlhf: false,
});

function backend(label: string, model: string, allowCatalogFallback = false): ResolvedCvBackend {
  return { kind: "openai-compatible", label, model, allowCatalogFallback, baseUrl: "https://example.test/v1", apiKey: "fixture-only" };
}

function response() {
  return Response.json({ choices: [{ message: { content: JSON.stringify({ summary: "Documentation and quality review." }) } }] });
}

test("tries a different provider before more models and renders Word and PDF", async (t) => {
  const models: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    const { model } = JSON.parse(String(init.body));
    models.push(model);
    return model === "working" ? response() : new Response("rate limited", { status: 429 });
  });
  assert.deepEqual(requestProblems(input), []);
  const result = await generateCopy(input, { backends: [
    backend("first", "busy"),
    backend("first-2", "later"),
    backend("second", "working"),
  ] });
  assert.deepEqual(models, ["busy", "working"]);
  assert.equal(result.model, "second:working");
  const { apply } = assembleCv(input, result.copy);
  assert.equal(apply.name, "Jamie Example");
  assert.equal((await renderDocx(apply)).subarray(0, 2).toString(), "PK");
  assert.equal(Buffer.from(await renderPdf(apply)).subarray(0, 4).toString(), "%PDF");
});

test("discovers a replacement when a configured model was retired", async (t) => {
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/models")) {
      calls.push("catalog");
      return Response.json({ data: [{ id: "retired" }, { id: "embed-only" }, { id: "supported-flash" }] });
    }
    const { model } = JSON.parse(String(init.body));
    calls.push(model);
    return model === "supported-flash" ? response() : new Response(null, { status: 404 });
  });
  const result = await generateCopy(input, { backends: [backend("first", "retired", true)] });
  assert.equal(result.model, "first:supported-flash");
  assert.deepEqual(calls, ["retired", "catalog", "supported-flash"]);
});

test("skips remaining models using rejected credentials and hides upstream content", async (t) => {
  const warn = t.mock.method(console, "warn", () => undefined);
  const request = t.mock.method(globalThis, "fetch", async () => new Response("private résumé text", { status: 401 }));
  await assert.rejects(
    generateCopy(input, { backends: [backend("first", "bad"), backend("first-2", "unused", true)] }),
    { message: CV_AI_UNAVAILABLE },
  );
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(warn.mock.calls[0].arguments[1], {
    timedOut: false,
    attempts: [{ provider: "first", outcome: 401 }],
  });
});

test("a hung provider cannot use more than the shared deadline", async (t) => {
  t.mock.method(console, "warn", () => undefined);
  const request = t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    await delay(10_000, undefined, { signal: init.signal! });
    return response();
  });
  await assert.rejects(generateCopy(input, {
    backends: [backend("first", "hung"), backend("second", "not-started")],
    budgetMs: 25,
  }), { message: CV_AI_UNAVAILABLE });
  assert.equal(request.mock.callCount(), 1);
});
