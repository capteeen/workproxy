import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { buyVirtualNumber, startNumberCardCheckout } from "@/lib/numbers/purchase";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = rateLimit(`numbers:${clientIp(request)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const user = await requireUser();
    const userLimit = rateLimit(`numbers-user:${user.id}`, 8, 10 * 60 * 1000);
    if (!userLimit.ok) return rateLimitResponse(userLimit.retryAfterSeconds);
    const body: unknown = await request.json();
    const method = body && typeof body === "object" && (body as { method?: unknown }).method === "card" ? "card" : "wallet";
    const result = method === "card"
      ? await startNumberCardCheckout(user, request, body)
      : await buyVirtualNumber(user, body);
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
