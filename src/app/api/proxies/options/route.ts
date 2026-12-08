import { NextResponse } from "next/server";
import { jsonError, HttpError } from "@/lib/http";
import { loadOptions } from "@/lib/proxies/pricing";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = rateLimit(`proxy-options:${clientIp(request)}`, 60, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const body = await request.json() as { serviceId?: string; planId?: string };
    if (!body.serviceId || !/^[a-z0-9-]{1,64}$/.test(body.serviceId)) throw new HttpError(400, "Unknown proxy type.");
    const options = await loadOptions(body.serviceId, body.planId);
    return NextResponse.json(options);
  } catch (error) {
    return jsonError(error);
  }
}
