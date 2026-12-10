import "server-only";
import { readEnv } from "@/lib/billing/config";
import { formatScaled, parseMoney } from "@/lib/money";
import type { InventoryNumber, NumberDetails, NumberSupplier, ProvisionResult, SupplierQuote } from "@/lib/numbers/suppliers/contract";
import { assertHttpsBase, supplierFetch } from "@/lib/numbers/suppliers/http";

// Zernio client. Used only when ZERNIO_API_KEY is set.
// Shapes follow the public v1 phone-number docs:
//   GET  /v1/phone-numbers/available?country&numberType=local&sms=true
//   GET  /v1/phone-numbers/countries
//   POST /v1/phone-numbers/purchase
//   GET  /v1/phone-numbers/{id}
// The host in the documented curl example is https://zernio.com/api.
// Purchase sends calls and SMS only (connectWhatsapp: false, wantsSms: true).
// This client is not called while the key is missing, and it does not place
// an order from search or price.

const DEFAULT_BASE = "https://zernio.com/api";

function baseUrl(): string {
  return assertHttpsBase(readEnv("ZERNIO_API_BASE_URL"), DEFAULT_BASE);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function cents(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) return null;
  return formatScaled(parseMoney((value / 100).toFixed(2)));
}

function featuresOf(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").map((item) => item.toLowerCase());
}

export class ZernioSupplier implements NumberSupplier {
  readonly id = "zernio" as const;

  configured(): boolean {
    return Boolean(readEnv("ZERNIO_API_KEY"));
  }

  private async call(path: string, init?: { method?: string; body?: unknown }): Promise<{ status: number; body: unknown }> {
    const key = readEnv("ZERNIO_API_KEY");
    if (!key) return { status: 503, body: null };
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
      numberType: "local",
      sms: "true",
      limit: String(Math.min(Math.max(input.limit ?? 8, 1), 25)),
    });
    const { status, body } = await this.call(`/v1/phone-numbers/available?${params.toString()}`);
    if (status >= 400) return [];
    const numbers = asRecord(body)?.numbers;
    if (!Array.isArray(numbers)) return [];
    return numbers.flatMap((item) => {
      const row = asRecord(item);
      if (!row || typeof row.phoneNumber !== "string") return [];
      const features = featuresOf(row.features);
      return [{
        display: row.phoneNumber,
        e164: row.phoneNumber,
        country: input.country,
        locality: typeof row.locality === "string" ? row.locality : null,
        voice: features.length === 0 || features.includes("voice"),
        sms: features.includes("sms"),
        paperwork: "none" as const,
        supplierMonthly: null,
        supplierCurrency: null,
        selectToken: null,
      }];
    });
  }

  async price(input: { country: string }): Promise<SupplierQuote> {
    const { status, body } = await this.call("/v1/phone-numbers/countries");
    if (status >= 400) {
      return { known: false, monthlyAmount: null, currency: null, paperwork: "unknown" };
    }
    const countries = asRecord(body)?.countries;
    if (!Array.isArray(countries)) {
      return { known: false, monthlyAmount: null, currency: null, paperwork: "unknown" };
    }
    const country = countries.map(asRecord).find((row) => row?.code === input.country);
    if (!country) {
      return { known: false, monthlyAmount: null, currency: null, paperwork: "unknown" };
    }
    const types = Array.isArray(country.types) ? country.types.map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row)) : [];
    const local = types.find((row) => row.numberType === "local") ?? types[0] ?? null;
    const needsKyc = local?.needsKyc === true || country.needsKyc === true;
    const sms = local ? local.smsAvailable !== false : country.smsAvailable !== false;
    if (!sms) {
      return { known: false, monthlyAmount: null, currency: "USD", paperwork: needsKyc ? "required" : "unknown" };
    }
    return {
      known: typeof local?.monthlyCents === "number" || typeof country.monthlyCents === "number",
      monthlyAmount: cents(local?.monthlyCents ?? country.monthlyCents),
      currency: "USD",
      paperwork: needsKyc ? "required" : "none",
    };
  }

  async buy(input: { country: string; reference: string }): Promise<ProvisionResult> {
    const inventory = await this.search({ country: input.country, limit: 5 });
    if (inventory.length === 0) {
      return { ok: false, reason: "unavailable", message: "No number with calls and texts is available for that country right now. Your wallet was not charged." };
    }
    const profileId = readEnv("ZERNIO_PROFILE_ID");
    const payload: Record<string, unknown> = {
      country: input.country,
      numberType: "local",
      wantsSms: true,
      connectWhatsapp: false,
      purchaseIntentId: input.reference,
    };
    if (profileId) payload.profileId = profileId;
    const { status, body } = await this.call("/v1/phone-numbers/purchase", { method: "POST", body: payload });
    if (status === 202) {
      return { ok: false, reason: "paperwork", message: "This country needs documents before a number can be activated. Your wallet was not charged." };
    }
    if (status === 409) {
      return { ok: false, reason: "unavailable", message: "No number is available for that country right now. Your wallet was not charged." };
    }
    if (status >= 400 || status === 0) {
      return { ok: false, reason: "supplier_error", message: "The number could not be provisioned. Your wallet was not charged." };
    }
    const record = asRecord(body);
    if (record?.status === "already_purchased" && typeof record.phoneNumber === "string" && typeof record.numberId === "string") {
      return {
        ok: true,
        e164: record.phoneNumber,
        supplierNumberId: record.numberId,
        status: "active",
        supplierMonthly: null,
        supplierCurrency: "USD",
      };
    }
    const phone = asRecord(record?.phoneNumber);
    const e164 = typeof phone?.phoneNumber === "string" ? phone.phoneNumber : null;
    const id = typeof phone?.id === "string" ? phone.id : null;
    const numberStatus = typeof phone?.status === "string" ? phone.status : "";
    if (!e164 || !id || numberStatus !== "active") {
      return { ok: false, reason: "supplier_error", message: "The number could not be activated. Your wallet was not charged." };
    }
    return {
      ok: true,
      e164,
      supplierNumberId: id,
      status: "active",
      supplierMonthly: null,
      supplierCurrency: "USD",
    };
  }

  async details(input: { supplierNumberId?: string | null }): Promise<NumberDetails> {
    if (!input.supplierNumberId) return { e164: null, status: "unknown", voice: false, sms: false };
    const { status, body } = await this.call(`/v1/phone-numbers/${encodeURIComponent(input.supplierNumberId)}`);
    if (status >= 400) return { e164: null, status: "unknown", voice: false, sms: false };
    const phone = asRecord(asRecord(body)?.phoneNumber);
    return {
      e164: typeof phone?.phoneNumber === "string" ? phone.phoneNumber : null,
      status: typeof phone?.status === "string" ? phone.status : "unknown",
      voice: true,
      sms: false,
    };
  }
}
