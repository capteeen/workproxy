import { BachsWebhookError } from "@bachs/sdk";
import { verifyBachsWebhook } from "@/lib/billing/bachs";
import { handleBachsEvent, RetryError } from "@/lib/billing/events";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  try {
    const event = verifyBachsWebhook(rawBody, request.headers);
    await handleBachsEvent(event);
  } catch (error) {
    if (error instanceof BachsWebhookError) return new Response("Invalid signature", { status: 400 });
    if (error instanceof RetryError) return new Response("Payment status is not ready", { status: 503 });
    if (error instanceof Error && error.message.includes("not configured")) {
      return new Response("Webhook is not configured", { status: 500 });
    }
    console.error("Bachs webhook failed");
    return new Response("Webhook handling failed", { status: 500 });
  }
  return new Response(null, { status: 200 });
}
