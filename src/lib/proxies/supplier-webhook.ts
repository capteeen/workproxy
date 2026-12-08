import { createHmac, timingSafeEqual } from "node:crypto";

export class SignatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SignatureError";
  }
}

// Signs sha256 HMAC over eventName + eventId + raw body. The header value is
// `sha256=<hex>`. This matches the reseller's PHP snippet:
// hash_hmac(algo, eventName + eventId + body, secret).
export function signSupplierWebhook(event: string, id: string, rawBody: string, secret: string, algo = "sha256"): string {
  const digest = createHmac(algo, secret).update(`${event}${id}${rawBody}`, "utf8").digest("hex");
  return `${algo}=${digest}`;
}

function signaturesMatch(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export type SupplierWebhook = {
  id: string;
  event: string;
  payload: unknown;
};

export function verifySupplierWebhook(rawBody: string, headers: Headers, secret: string): SupplierWebhook {
  const event = headers.get("webhook-event")?.trim() ?? "";
  const id = headers.get("webhook-id")?.trim() ?? "";
  const signature = headers.get("webhook-signature")?.trim() ?? "";
  if (!event || !id || !signature) throw new SignatureError("Missing webhook headers.");
  if (event.length > 80 || id.length > 200) throw new SignatureError("Unexpected webhook headers.");
  const parts = signature.split("=");
  const algo = parts[0];
  const hex = parts.slice(1).join("=");
  if (algo !== "sha256" || !/^[0-9a-f]{64}$/i.test(hex)) {
    throw new SignatureError("Unsupported webhook signature.");
  }
  const expected = signSupplierWebhook(event, id, rawBody, secret);
  if (!signaturesMatch(expected.toLowerCase(), `${algo}=${hex.toLowerCase()}`)) {
    throw new SignatureError("Invalid webhook signature.");
  }
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    throw new SignatureError("Webhook body is not JSON.");
  }
  return { id, event, payload };
}
