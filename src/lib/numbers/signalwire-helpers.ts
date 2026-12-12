import type { InboundMessage, InventoryNumber, Paperwork } from "@/lib/numbers/suppliers/contract";

export type EnvLike = Record<string, string | undefined>;

export function normalizeSignalWireSpaceUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^http:\/\//i.test(trimmed)) return null;
  const withScheme = /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" || !url.hostname || !url.hostname.includes(".")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function signalwireConfiguredInEnv(env: EnvLike): boolean {
  return Boolean(
    normalizeSignalWireSpaceUrl(env.SIGNALWIRE_SPACE_URL) &&
    env.SIGNALWIRE_PROJECT_ID?.trim() &&
    env.SIGNALWIRE_API_TOKEN?.trim(),
  );
}

export function estimatedSignalWireMonthly(country: string): string {
  const code = country.trim().toUpperCase();
  if (code === "US" || code === "CA") return "0.50";
  return "1.00";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function paperworkFromAddressReq(value: unknown): Paperwork {
  if (value == null || value === "" || value === "none" || value === false) return "none";
  if (typeof value === "string") return "required";
  return "unknown";
}

export function parseSignalWireCapabilities(value: unknown): { voice: boolean; sms: boolean } {
  if (Array.isArray(value)) {
    const lower = value.filter((item): item is string => typeof item === "string").map((item) => item.toLowerCase());
    return { voice: lower.includes("voice"), sms: lower.includes("sms") };
  }
  const caps = asRecord(value);
  if (!caps) return { voice: false, sms: false };
  return {
    voice: caps.voice === true || caps.Voice === true || caps.VOICE === true,
    sms: caps.sms === true || caps.SMS === true || caps.Sms === true,
  };
}

export function parseSignalWireAvailable(body: unknown, fallbackCountry: string): InventoryNumber[] {
  const root = asRecord(body);
  const list = Array.isArray(root?.available_phone_numbers)
    ? root.available_phone_numbers
    : Array.isArray(root?.data)
      ? root.data
      : [];
  const monthly = estimatedSignalWireMonthly(fallbackCountry);

  return list.flatMap((item) => {
    const row = asRecord(item);
    if (!row) return [];
    const e164 = typeof row.phone_number === "string"
      ? row.phone_number.trim()
      : typeof row.e164 === "string"
        ? row.e164.trim()
        : "";
    if (!e164.startsWith("+")) return [];
    const caps = parseSignalWireCapabilities(row.capabilities);
    const locality =
      (typeof row.locality === "string" && row.locality.trim()) ||
      (typeof row.rate_center === "string" && row.rate_center.trim()) ||
      (typeof row.region === "string" && row.region.trim()) ||
      null;
    const country =
      (typeof row.iso_country === "string" && row.iso_country.trim().toUpperCase()) ||
      (typeof row.country_code === "string" && row.country_code.trim().toUpperCase()) ||
      fallbackCountry;
    return [{
      display: typeof row.friendly_name === "string" && row.friendly_name.trim() ? row.friendly_name.trim() : e164,
      e164,
      country,
      locality,
      voice: caps.voice,
      sms: caps.sms,
      paperwork: paperworkFromAddressReq(row.address_requirements),
      supplierMonthly: monthly,
      supplierCurrency: "USD",
      selectToken: null,
    }];
  });
}

export function isSignalWirePaperworkError(body: unknown): boolean {
  const root = asRecord(body);
  const message = [root?.message, root?.detail, root?.error_message]
    .filter((item): item is string => typeof item === "string")
    .join(" ");
  return /address|document|regulation|bundle|kyc|compliance/i.test(message);
}

export function filterInboundMessages(
  body: unknown,
  options: { e164: string; since?: Date | null; until?: Date | null; limit?: number },
): InboundMessage[] {
  const root = asRecord(body);
  const list = Array.isArray(root?.messages)
    ? root.messages
    : Array.isArray(root?.data)
      ? root.data
      : [];
  const target = options.e164.trim();
  const minTime = options.since ? options.since.getTime() - 60_000 : null;
  const maxTime = options.until ? options.until.getTime() : null;
  const limit = Math.min(Math.max(options.limit ?? 25, 1), 100);

  const parsed: Array<InboundMessage & { ts: number }> = [];
  for (const item of list) {
    const row = asRecord(item);
    if (!row) continue;
    const direction = typeof row.direction === "string" ? row.direction.toLowerCase() : "";
    if (!direction.startsWith("inbound")) continue;
    const to = typeof row.to === "string" ? row.to.trim() : "";
    if (to !== target) continue;
    const text = typeof row.body === "string" ? row.body : "";
    const from = typeof row.from === "string" ? row.from.trim() : "Unknown";
    const id =
      (typeof row.sid === "string" && row.sid) ||
      (typeof row.id === "string" && row.id) ||
      `${from}:${row.date_created ?? ""}`;
    const rawDate =
      (typeof row.date_sent === "string" && row.date_sent) ||
      (typeof row.date_created === "string" && row.date_created) ||
      (typeof row.created_at === "string" && row.created_at) ||
      "";
    const ts = rawDate ? Date.parse(rawDate) : Number.NaN;
    if (Number.isNaN(ts)) continue;
    if (minTime !== null && ts < minTime) continue;
    if (maxTime !== null && ts > maxTime) continue;
    parsed.push({
      id,
      from,
      to,
      body: text,
      receivedAt: new Date(ts).toISOString(),
      ts,
    });
  }

  parsed.sort((a, b) => b.ts - a.ts);
  return parsed.slice(0, limit).map(({ id, from, to, body: messageBody, receivedAt }) => ({
    id,
    from,
    to,
    body: messageBody,
    receivedAt,
  }));
}
