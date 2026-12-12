import "server-only";
import { readEnv } from "@/lib/billing/config";
import {
  estimatedSignalWireMonthly,
  filterInboundMessages,
  isSignalWirePaperworkError,
  normalizeSignalWireSpaceUrl,
  parseSignalWireAvailable,
  parseSignalWireCapabilities,
  signalwireConfiguredInEnv,
} from "@/lib/numbers/signalwire-helpers";
import type {
  InboundMessage,
  InventoryNumber,
  NumberDetails,
  NumberSupplier,
  ProvisionResult,
  SupplierQuote,
} from "@/lib/numbers/suppliers/contract";
import { SupplierCallError } from "@/lib/numbers/suppliers/http";

// SignalWire LaML Compatibility REST client.
// Active when SIGNALWIRE_SPACE_URL, SIGNALWIRE_PROJECT_ID, and SIGNALWIRE_API_TOKEN are set.
// Endpoints used:
//   GET    /api/laml/2010-04-01/Accounts/{ProjectId}/AvailablePhoneNumbers/{Country}/{Local|Mobile}.json
//   POST   /api/laml/2010-04-01/Accounts/{ProjectId}/IncomingPhoneNumbers.json
//   GET    /api/laml/2010-04-01/Accounts/{ProjectId}/IncomingPhoneNumbers/{Sid}.json
//   DELETE /api/laml/2010-04-01/Accounts/{ProjectId}/IncomingPhoneNumbers/{Sid}.json
//   GET    /api/laml/2010-04-01/Accounts/{ProjectId}/Messages.json?To={E164}

function credentials(): { origin: string; projectId: string; token: string } | null {
  const origin = normalizeSignalWireSpaceUrl(readEnv("SIGNALWIRE_SPACE_URL"));
  const projectId = readEnv("SIGNALWIRE_PROJECT_ID");
  const token = readEnv("SIGNALWIRE_API_TOKEN");
  if (!origin || !projectId || !token) return null;
  return { origin, projectId, token };
}

function areaFor(country: string): string | undefined {
  const specific = readEnv(`SIGNALWIRE_AREA_${country}`)?.trim();
  if (specific && /^[0-9]{1,6}$/.test(specific)) return specific;
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export class SignalWireSupplier implements NumberSupplier {
  readonly id = "signalwire" as const;

  configured(): boolean {
    return signalwireConfiguredInEnv(process.env);
  }

  private async callAccount(
    subpath: string,
    init?: { method?: "GET" | "POST" | "DELETE"; form?: Record<string, string> },
  ): Promise<{ status: number; body: unknown }> {
    const creds = credentials();
    if (!creds) return { status: 503, body: null };
    const auth = Buffer.from(`${creds.projectId}:${creds.token}`).toString("base64");
    const url = `${creds.origin}/api/laml/2010-04-01/Accounts/${encodeURIComponent(creds.projectId)}${subpath}`;
    const headers: Record<string, string> = {
      Accept: "application/json",
      Authorization: `Basic ${auth}`,
    };
    let encodedBody: string | undefined;
    if (init?.form) {
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      encodedBody = new URLSearchParams(init.form).toString();
    }
    let response: Response;
    try {
      response = await fetch(url, {
        method: init?.method ?? "GET",
        headers,
        body: encodedBody,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new SupplierCallError("The number supplier did not respond.", 0);
    }
    const text = await response.text();
    if (!text) return { status: response.status, body: null };
    try {
      return { status: response.status, body: JSON.parse(text) as unknown };
    } catch {
      return { status: response.status, body: null };
    }
  }

  private async searchKind(
    country: string,
    kind: "Local" | "Mobile",
    limit: number,
  ): Promise<InventoryNumber[]> {
    const params = new URLSearchParams({
      SmsEnabled: "true",
      VoiceEnabled: "true",
      PageSize: String(Math.min(Math.max(limit, 1), 25)),
    });
    const area = areaFor(country);
    if (area && kind === "Local") params.set("AreaCode", area);
    const { status, body } = await this.callAccount(
      `/AvailablePhoneNumbers/${encodeURIComponent(country)}/${kind}.json?${params.toString()}`,
    );
    if (status >= 400) return [];
    return parseSignalWireAvailable(body, country);
  }

  async search(input: { country: string; limit?: number }): Promise<InventoryNumber[]> {
    const limit = Math.min(Math.max(input.limit ?? 8, 1), 25);
    const local = await this.searchKind(input.country, "Local", limit);
    const usableLocal = local.filter((row) => row.voice && row.sms && row.paperwork !== "required");
    if (usableLocal.length > 0) return local;
    const mobile = await this.searchKind(input.country, "Mobile", limit);
    if (mobile.length === 0) return local;
    const seen = new Set<string>();
    const combined: InventoryNumber[] = [];
    for (const row of [...mobile, ...local]) {
      const key = row.e164 ?? row.display;
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(row);
    }
    return combined.slice(0, limit);
  }

  async price(input: { country: string }): Promise<SupplierQuote> {
    const rows = await this.search({ country: input.country, limit: 5 });
    if (rows.length === 0) {
      return { known: false, monthlyAmount: null, currency: "USD", paperwork: "unknown" };
    }
    const usable = rows.filter((row) => row.voice && row.sms && row.paperwork !== "required");
    if (usable.length === 0 && rows.every((row) => row.paperwork === "required")) {
      return {
        known: true,
        monthlyAmount: estimatedSignalWireMonthly(input.country),
        currency: "USD",
        paperwork: "required",
      };
    }
    const pick = usable[0] ?? rows[0];
    return {
      known: true,
      monthlyAmount: pick.supplierMonthly ?? estimatedSignalWireMonthly(input.country),
      currency: "USD",
      paperwork: pick.paperwork,
    };
  }

  async buy(input: { country: string; reference: string }): Promise<ProvisionResult> {
    const rows = await this.search({ country: input.country, limit: 8 });
    const candidates = rows.filter(
      (row): row is InventoryNumber & { e164: string } =>
        Boolean(row.e164) && row.voice && row.sms && row.paperwork !== "required",
    );
    if (candidates.length === 0) {
      const paperwork = rows.length > 0 && rows.every((row) => row.paperwork === "required");
      return paperwork
        ? {
            ok: false,
            reason: "paperwork",
            message: "This country needs documents before a number can be activated. Your wallet was not charged.",
          }
        : {
            ok: false,
            reason: "unavailable",
            message: "No number with calls and texts is available for that country right now. Your wallet was not charged.",
          };
    }

    for (const pick of candidates.slice(0, 2)) {
      const { status, body } = await this.callAccount("/IncomingPhoneNumbers.json", {
        method: "POST",
        form: {
          PhoneNumber: pick.e164,
          FriendlyName: `WorkProxy ${input.reference}`,
        },
      });
      if (status >= 200 && status < 300) {
        const record = asRecord(body);
        const e164 = typeof record?.phone_number === "string" ? record.phone_number.trim() : pick.e164;
        const sid =
          (typeof record?.sid === "string" && record.sid.trim()) ||
          (typeof record?.id === "string" && record.id.trim()) ||
          "";
        if (!e164 || !sid) {
          return {
            ok: false,
            reason: "supplier_error",
            message: "The number could not be activated. Your wallet was not charged.",
          };
        }
        return {
          ok: true,
          e164,
          supplierNumberId: sid,
          status: "active",
          supplierMonthly: pick.supplierMonthly ?? estimatedSignalWireMonthly(input.country),
          supplierCurrency: "USD",
        };
      }
      if (isSignalWirePaperworkError(body)) {
        return {
          ok: false,
          reason: "paperwork",
          message: "This country needs documents before a number can be activated. Your wallet was not charged.",
        };
      }
    }

    return {
      ok: false,
      reason: "supplier_error",
      message: "The number could not be provisioned. Your wallet was not charged.",
    };
  }

  async details(input: { supplierNumberId?: string | null; e164?: string | null }): Promise<NumberDetails> {
    if (input.supplierNumberId) {
      const { status, body } = await this.callAccount(
        `/IncomingPhoneNumbers/${encodeURIComponent(input.supplierNumberId)}.json`,
      );
      if (status < 400) {
        const row = asRecord(body);
        if (row) {
          const caps = parseSignalWireCapabilities(row.capabilities);
          return {
            e164: typeof row.phone_number === "string" ? row.phone_number : input.e164 ?? null,
            status: "active",
            voice: caps.voice,
            sms: caps.sms,
          };
        }
      }
      if (status === 404) {
        return { e164: input.e164 ?? null, status: "released", voice: false, sms: false };
      }
    }
    if (input.e164) {
      const params = new URLSearchParams({ PhoneNumber: input.e164, PageSize: "5" });
      const { status, body } = await this.callAccount(`/IncomingPhoneNumbers.json?${params.toString()}`);
      if (status < 400) {
        const list = asRecord(body)?.incoming_phone_numbers;
        if (Array.isArray(list)) {
          const match = list.map(asRecord).find((row) => row?.phone_number === input.e164);
          if (match) {
            const caps = parseSignalWireCapabilities(match.capabilities);
            return {
              e164: input.e164,
              status: "active",
              voice: caps.voice,
              sms: caps.sms,
            };
          }
        }
      }
    }
    return { e164: input.e164 ?? null, status: "unknown", voice: false, sms: false };
  }

  async messages(input: {
    e164: string;
    since?: Date | null;
    until?: Date | null;
    limit?: number;
  }): Promise<InboundMessage[]> {
    const pageSize = Math.min(Math.max((input.limit ?? 25) * 2, 20), 100);
    const params = new URLSearchParams({
      To: input.e164,
      PageSize: String(pageSize),
    });
    const { status, body } = await this.callAccount(`/Messages.json?${params.toString()}`);
    if (status >= 400) {
      throw new SupplierCallError("Messages could not be loaded right now.", status);
    }
    return filterInboundMessages(body, input);
  }

  async release(input: { supplierNumberId: string }): Promise<{ ok: boolean; held?: boolean }> {
    const { status } = await this.callAccount(
      `/IncomingPhoneNumbers/${encodeURIComponent(input.supplierNumberId)}.json`,
      { method: "DELETE" },
    );
    if (status === 200 || status === 204 || status === 404) return { ok: true };
    if (status === 422) return { ok: false, held: true };
    return { ok: false };
  }
}
