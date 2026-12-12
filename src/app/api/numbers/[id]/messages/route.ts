import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { listInboundMessagesForUser } from "@/lib/numbers/lifecycle";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const ipLimit = rateLimit(`number-msgs-ip:${clientIp(_request)}`, 40, 60 * 1000);
  if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSeconds);
  try {
    const user = await requireUser();
    const userLimit = rateLimit(`number-msgs-user:${user.id}`, 30, 60 * 1000);
    if (!userLimit.ok) return rateLimitResponse(userLimit.retryAfterSeconds);
    const { id } = await context.params;
    const result = await listInboundMessagesForUser(user.id, id);
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
