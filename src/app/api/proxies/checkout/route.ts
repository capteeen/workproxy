import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { payProxyByCard, payProxyFromWallet } from "@/lib/proxies/checkout";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = rateLimit(`proxy-checkout:${clientIp(request)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const user = await requireUser();
    const body = await request.json() as { method?: string; expectedAmount?: string; draft?: unknown };
    if (!body.expectedAmount) return NextResponse.json({ error: "Missing price." }, { status: 400 });
    if (body.method === "card") {
      const result = await payProxyByCard(user, request, body.draft ?? body, body.expectedAmount);
      return NextResponse.json(result);
    }
    const result = await payProxyFromWallet(user, body.draft ?? body, body.expectedAmount);
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
