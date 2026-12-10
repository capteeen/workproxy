import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { assembleCv } from "@/lib/cv/assemble";
import { GenerationError, generateCopy } from "@/lib/cv/generate";
import { NOT_CONFIGURED_MESSAGE, generationConfigured } from "@/lib/cv/models";
import { currentUser } from "@/lib/access";
import { hasAccess } from "@/lib/shop/access";
import { CV_PRODUCT_ID } from "@/lib/cv/payment";
import { renderDocx } from "@/lib/cv/render-docx";
import { renderPdf } from "@/lib/cv/render-pdf";
import { parseRequest, requestProblems } from "@/lib/cv/schema";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limit = rateLimit(`cv-generate:${clientIp(req)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);

  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to generate a CV." }, { status: 401 });
    }
    const owned = await hasAccess(user.id, CV_PRODUCT_ID);
    if (!owned) {
      return NextResponse.json({ error: "Buy CV tailoring before a CV can be generated." }, { status: 402 });
    }
    const body = await req.json();
    const input = parseRequest(body);
    if (!generationConfigured()) {
      return NextResponse.json({ configured: false, message: NOT_CONFIGURED_MESSAGE }, { status: 503 });
    }
    const problems = requestProblems(input);
    if (problems.length) {
      return NextResponse.json({ error: problems[0] }, { status: 400 });
    }
    const { copy, model } = await generateCopy(input);
    const { apply, target } = assembleCv(input, copy);
    const [docx, pdf, targetDocx, targetPdf] = await Promise.all([
      renderDocx(apply),
      renderPdf(apply),
      target ? renderDocx(target) : Promise.resolve(null),
      target ? renderPdf(target) : Promise.resolve(null),
    ]);
    return NextResponse.json({
      configured: true,
      model,
      flags: apply.flags,
      apply,
      target,
      files: {
        docx: docx.toString("base64"),
        pdf: Buffer.from(pdf).toString("base64"),
        targetDocx: targetDocx ? targetDocx.toString("base64") : null,
        targetPdf: targetPdf ? Buffer.from(targetPdf).toString("base64") : null,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "The form could not be read. Check the selections and try again." }, { status: 400 });
    }
    if (error instanceof GenerationError) {
      return NextResponse.json({ configured: true, error: error.message }, { status: 502 });
    }
    console.error("CV generate failed");
    return NextResponse.json({ error: "The CV could not be generated." }, { status: 500 });
  }
}
