import "server-only";
import { Bachs, webhooks, type WebhookEvent } from "@bachs/sdk";
import { HttpError } from "@/lib/http";
import { readEnv } from "@/lib/billing/config";

export function bachsClient(): Bachs {
  const apiKey = readEnv("BACHS_API_KEY");
  if (!apiKey) throw new Error("Bachs API key is not configured.");
  const baseURL = readEnv("BACHS_API_BASE_URL");
  return new Bachs({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    logLevel: "warn",
  });
}

export function verifyBachsWebhook(rawBody: string, headers: Headers): WebhookEvent {
  const secret = readEnv("BACHS_WEBHOOK_SECRET");
  if (!secret) throw new Error("Webhook signing secret is not configured.");
  return webhooks.constructEvent(rawBody, headers, secret);
}

function isPublicHttp(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host === "0.0.0.0" || host === "::1") return false;
    if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function publicAppUrl(request: Request): string | null {
  const fromEnv = readEnv("BACHS_APP_URL")?.replace(/\/$/, "");
  if (fromEnv && isPublicHttp(fromEnv)) return fromEnv;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return null;
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  const url = `${proto}://${host}`;
  return isPublicHttp(url) ? url : null;
}

export async function createBachsCheckout(request: Request, input: {
  amount: string;
  currency: string;
  reference: string;
  email: string;
  name: string;
  successPath: string;
  cancelPath: string;
  metadata: Record<string, string>;
}): Promise<{ checkoutId: string; checkoutUrl: string }> {
  const base = publicAppUrl(request);
  if (!base) {
    throw new HttpError(422, "Bachs needs a public return address. Set BACHS_APP_URL to the site origin, such as https://workproxy.fun.");
  }
  try {
    const checkout = await bachsClient().checkoutSessions.create({
      pricing: { currency: input.currency, amount: input.amount },
      customer: { email: input.email, name: input.name.trim() || "Customer" },
      success_url: `${base}${input.successPath}`,
      cancel_url: `${base}${input.cancelPath}`,
      reference: input.reference,
      metadata: input.metadata,
    }, { idempotencyKey: input.reference });
    return { checkoutId: checkout.checkout_id, checkoutUrl: checkout.checkout_url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bachs checkout could not be created.";
    throw new HttpError(502, message.replace(/sk_(?:sandbox|live)_[A-Za-z0-9_-]+/g, "[key]").slice(0, 300));
  }
}

export async function readPaidCheckout(checkoutId: string): Promise<{
  paid: boolean;
  amount: string;
  currency: string;
  reference: string | null;
  pending: boolean;
}> {
  const session = await bachsClient().checkoutSessions.get(checkoutId);
  return {
    paid: session.payment_status === "paid",
    pending: session.payment_status == null,
    amount: session.amount ?? "",
    currency: (session.currency ?? "").toUpperCase(),
    reference: session.reference ?? null,
  };
}
