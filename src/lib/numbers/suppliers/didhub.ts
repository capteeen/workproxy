import "server-only";
import { readEnv } from "@/lib/billing/config";
import { formatScaled, parseMoney } from "@/lib/money";
import type { InventoryNumber, NumberDetails, NumberSupplier, Paperwork, ProvisionResult, SupplierQuote } from "@/lib/numbers/suppliers/contract";
import { assertHttpsBase, supplierFetch } from "@/lib/numbers/suppliers/http";

// DIDHub client. Used only when DIDHUB_API_KEY is set.
// Shapes follow the published OpenAPI at https://didhub.io/docs/openapi.json
// (base https://api.didhub.io/v1):
//   GET  /catalog/search?country&type&area_code&limit
//   POST /numbers  { select_token, client_order_id }
//   GET  /numbers/{e164}
// Ordering requires a select_token from search. This client does not send any
// other buy body. It is not called while the key is missing.

const DEFAULT_BASE = "https://api.didhub.io/v1";

function baseUrl(): string {
  return assertHttpsBase(readEnv("DIDHUB_API_BASE_URL"), DEFAULT_BASE);
}

function areaFor(country: string): string | undefined {
  const specific = readEnv(`DIDHUB_AREA_${country}`)?.trim();
  if (specific && /^[0-9A-Za-z]{1,8}$/.test(specific)) return specific;
  if (country === "GB") return "20";
  return undefined;
}

function money(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return formatScaled(parseMoney(value.toFixed(6)));
  }
  if (typeof value === "string" && /^\d+(\.\d{1,6})?$/.test(value.trim())) {
    return formatScaled(parseMoney(value.trim()));
  }
  return null;
}

function cents(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return null;
  return formatScaled(parseMoney((value / 100).toFixed(2)));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function paperworkOf(row: Record<string, unknown>): Paperwork {
  if (row.compliance_required === true || row.requires_activation === true) return "required";
  if (row.compliance_required === false && row.requires_activation === false) return "none";
  return "unknown";
}

function capabilityList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").map((item) => item.toLowerCase());
}

export class DidhubSupplier implements NumberSupplier {
  readonly id = "didhub" as const;

  configured(): boolean {
    return Boolean(readEnv("DIDHUB_API_KEY"));
  }

  private async call(path: string, init?: { method?: string; body?: unknown }): Promise<{ status: number; body: unknown }> {
    const key = readEnv("DIDHUB_API_KEY");
    if (!key) {
      return { status: 503, body: null };
    }
    return supplierFetch(`${baseUrl()}${path}`, {
      method: init?.method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: init?.body,
    });
  }

  async search(input: { country: string; limit?: number }): Promise<InventoryNumber[]> {
    const params = new URLSearchParams({
      country: input.country,
      type: "geographic",
      limit: String(Math.min(Math.max(input.limit ?? 8, 1), 25)),
    });
    const area = areaFor(input.country);
    if (area) params.set("area_code", area);
    const { status, body } = await this.call(`/catalog/search?${params.toString()}`);
    if (status >= 400) return [];
    const data = asRecord(asRecord(body)?.data);
    const results = data?.results;
    if (!Array.isArray(results)) return [];
    return results.flatMap((item) => {
      const row = asRecord(item);
      if (!row || typeof row.e164 !== "string") return [];
      const capabilities = capabilityList(row.capabilities);
      const currency = typeof row.currency === "string" && /^[A-Za-z]{3}$/.test(row.currency) ? row.currency.toUpperCase() : null;
      return [{
        display: row.e164,
        e164: row.e164,
        country: typeof row.country === "string" ? row.country : input.country,
        locality: typeof row.city === "string" ? row.city : null,
        voice: capabilities.includes("voice"),
        sms: capabilities.includes("sms"),
        paperwork: paperworkOf(row),
        supplierMonthly: money(row.monthly_price),
        supplierCurrency: currency,
        selectToken: typeof row.select_token === "string" ? row.select_token : null,
      }];
    });
  }

  async price(input: { country: string }): Promise<SupplierQuote> {
    const rows = await this.search({ country: input.country, limit: 8 });
    if (rows.length === 0) {
      return { known: false, monthlyAmount: null, currency: null, paperwork: "unknown" };
    }
    const usable = rows.filter((row) => row.paperwork !== "required" && row.voice && row.sms);
    if (usable.length === 0 && rows.every((row) => row.paperwork === "required")) {
      return {
        known: rows[0].supplierMonthly != null,
        monthlyAmount: rows[0].supplierMonthly,
        currency: rows[0].supplierCurrency,
        paperwork: "required",
      };
    }
    const pick = usable[0] ?? rows[0];
    return {
      known: pick.supplierMonthly != null,
      monthlyAmount: pick.supplierMonthly,
      currency: pick.supplierCurrency,
      paperwork: pick.paperwork,
    };
  }

  async buy(input: { country: string; reference: string }): Promise<ProvisionResult> {
    const rows = await this.search({ country: input.country, limit: 8 });
    const pick = rows.find((row) => row.voice && row.sms && row.paperwork !== "required" && row.selectToken);
    if (!pick?.selectToken) {
      const paperwork = rows.length > 0 && rows.every((row) => row.paperwork === "required");
      return paperwork
        ? { ok: false, reason: "paperwork", message: "This country needs documents before a number can be activated. Your wallet was not charged." }
        : { ok: false, reason: "unavailable", message: "No number with calls and texts is available for that country right now. Your wallet was not charged." };
    }
    const { status, body } = await this.call("/numbers", {
      method: "POST",
      body: { select_token: pick.selectToken, client_order_id: input.reference },
    });
    if (status === 409) {
      return { ok: false, reason: "unavailable", message: "That number is no longer available. Your wallet was not charged." };
    }
    if (status >= 400 || status === 0) {
      return { ok: false, reason: "supplier_error", message: "The number could not be provisioned. Your wallet was not charged." };
    }
    const data = asRecord(asRecord(body)?.data);
    const number = asRecord(data?.number);
    const e164 = typeof number?.e164 === "string" ? number.e164 : null;
    const id = typeof number?.id === "string" ? number.id : null;
    const numberStatus = typeof number?.status === "string" ? number.status : "";
    if (numberStatus === "pending_documents") {
      return { ok: false, reason: "paperwork", message: "This country needs documents before a number can be activated. Your wallet was not charged." };
    }
    if (!e164 || !id || numberStatus !== "active") {
      return { ok: false, reason: "supplier_error", message: "The number could not be activated. Your wallet was not charged." };
    }
    const currency = typeof number?.currency === "string" && /^[A-Za-z]{3}$/.test(number.currency) ? number.currency.toUpperCase() : pick.supplierCurrency;
    return {
      ok: true,
      e164,
      supplierNumberId: id,
      status: "active",
      supplierMonthly: cents(number?.monthly_price_cents) ?? pick.supplierMonthly,
      supplierCurrency: currency,
    };
  }

  async details(input: { supplierNumberId?: string | null; e164?: string | null }): Promise<NumberDetails> {
    if (input.e164) {
      const { status, body } = await this.call(`/numbers/${encodeURIComponent(input.e164)}`);
      if (status < 400) {
        const root = asRecord(body);
        const data = asRecord(root?.data);
        const number = asRecord(data?.number) ?? data ?? asRecord(root?.number);
        if (number && (typeof number.e164 === "string" || typeof number.status === "string")) {
          const capabilities = capabilityList(number.capabilities);
          return {
            e164: typeof number.e164 === "string" ? number.e164 : input.e164,
            status: typeof number.status === "string" ? number.status : "unknown",
            voice: capabilities.includes("voice"),
            sms: capabilities.includes("sms"),
          };
        }
      }
    }
    const { body } = await this.call("/numbers?limit=50");
    const numbers = asRecord(asRecord(body)?.data)?.numbers;
    if (Array.isArray(numbers)) {
      for (const item of numbers) {
        const row = asRecord(item);
        if (!row) continue;
        const matches = row.id === input.supplierNumberId || row.e164 === input.e164;
        if (!matches) continue;
        const capabilities = capabilityList(row.capabilities);
        return {
          e164: typeof row.e164 === "string" ? row.e164 : null,
          status: typeof row.status === "string" ? row.status : "unknown",
          voice: capabilities.includes("voice"),
          sms: capabilities.includes("sms"),
        };
      }
    }
    return { e164: input.e164 ?? null, status: "unknown", voice: false, sms: false };
  }
}
