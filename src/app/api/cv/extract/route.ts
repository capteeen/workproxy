import { NextResponse } from "next/server";
import { ExtractError, extractUpload } from "@/lib/cv/extract";
import { parseCv } from "@/lib/cv/parse";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  const limit = rateLimit(`cv-extract:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  try {
    const contentType = req.headers.get("content-type") ?? "";
    let text = "";
    if (contentType.includes("application/json")) {
      const body = await req.json().catch(() => null) as { text?: unknown } | null;
      text = typeof body?.text === "string" ? body.text : "";
      if (text.length > 200_000) {
        return NextResponse.json({ error: "That paste is too long.", code: "size" }, { status: 413 });
      }
      if (text.trim().length < 40) {
        return NextResponse.json({ error: "Paste more of the CV text.", code: "empty" }, { status: 422 });
      }
    } else {
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Choose a PDF or DOCX.", code: "type" }, { status: 400 });
      }
      text = await extractUpload(file.name, file.type, new Uint8Array(await file.arrayBuffer()));
    }
    return NextResponse.json(parseCv(text));
  } catch (error) {
    if (error instanceof ExtractError) {
      const status = error.code === "size" ? 413 : error.code === "type" ? 415 : 422;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    console.error("CV extract failed");
    return NextResponse.json({ error: "The CV could not be read." }, { status: 500 });
  }
}
