import "server-only";
import { formatScaled, parseMoney } from "@/lib/money";
import { readEnv, supplierConfigured } from "@/lib/billing/config";
import { emptyOptions } from "@/lib/proxies/catalogue";
import type { Plan, ServiceCard, ServiceOptions } from "@/lib/proxies/types";

const DEFAULT_BASE = "https://api.proxy-cheap.com";

export class SupplierError extends Error {
  status: number;
  balance: boolean;

  constructor(message: string, status: number, balance = false) {
    super(message);
    this.name = "SupplierError";
    this.status = status;
    this.balance = balance;
  }
}

export function supplierBaseUrl(): string {
  const raw = readEnv("PROXYCHEAP_API_BASE_URL") || DEFAULT_BASE;
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new SupplierError("The reseller base URL must use https.", 500);
  return url.origin;
}

function moneyField(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return formatScaled(parseMoney(value.toFixed(6)));
  }
  if (typeof value === "string" && /^\d+(\.\d{1,6})?$/.test(value.trim())) {
    return formatScaled(parseMoney(value.trim()));
  }
  return null;
}

function friendly(body: unknown, status: number): { message: string; balance: boolean } {
  const text = JSON.stringify(body ?? "");
  const balance = status === 402 || /insufficient|not enough balance|low balance/i.test(text);
  if (balance) return { message: "The reseller balance could not cover this order.", balance: true };
  if (body && typeof body === "object" && "errors" in body) {
    const errors = (body as { errors?: Record<string, { code?: string }[]> }).errors ?? {};
    const code = Object.values(errors).flat()[0]?.code;
    if (code === "NO_SUCH_REGION") return { message: "That region is not available.", balance: false };
    if (code === "NO_SUCH_CITY") return { message: "That city is not available.", balance: false };
    if (code === "NO_SUCH_ISP") return { message: "That network is not available.", balance: false };
    if (code === "NOT_ALLOWED") return { message: "That option is not available for this proxy.", balance: false };
    if (code) return { message: "The reseller rejected that configuration.", balance: false };
  }
  return { message: "The reseller could not complete that request.", balance: false };
}

async function supplierRequest(path: string, init?: { method?: string; body?: unknown }): Promise<unknown> {
  if (!supplierConfigured()) throw new SupplierError("Reseller API keys are not configured.", 503);
  const key = readEnv("PROXYCHEAP_API_KEY");
  const secret = readEnv("PROXYCHEAP_API_SECRET");
  if (!key || !secret) throw new SupplierError("Reseller API keys are not configured.", 503);
  let response: Response;
  try {
    response = await fetch(`${supplierBaseUrl()}${path}`, {
      method: init?.method ?? "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Api-Key": key,
        "X-Api-Secret": secret,
      },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new SupplierError("The reseller did not respond.", 0);
  }
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { detail: "Unreadable response" };
    }
  }
  if (response.status >= 400) {
    const parsed = friendly(body, response.status);
    throw new SupplierError(parsed.message, response.status, parsed.balance);
  }
  if (body && typeof body === "object" && "errors" in body) {
    const parsed = friendly(body, 422);
    throw new SupplierError(parsed.message, 422, parsed.balance);
  }
  return body;
}

function plansOf(value: unknown): Plan[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const plan = item as { id?: unknown; label?: unknown };
    if (typeof plan.id !== "string") return [];
    return [{ id: plan.id, label: typeof plan.label === "string" ? plan.label : plan.id }];
  });
}

export async function fetchServices(): Promise<ServiceCard[]> {
  const body = await supplierRequest("/v2/order") as { services?: unknown };
  if (!Array.isArray(body?.services)) throw new SupplierError("The reseller catalogue was unreadable.", 502);
  return body.services.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const service = item as { id?: unknown; label?: unknown; plans?: unknown };
    if (typeof service.id !== "string") return [];
    const plans = plansOf(service.plans);
    const trafficOnly = service.id.startsWith("rotating-");
    return [{
      id: service.id,
      label: typeof service.label === "string" ? service.label : service.id,
      subtitle: trafficOnly ? "Traffic in gigabytes" : "Choose a location and period",
      blurb: typeof service.label === "string" ? service.label : service.id,
      plans,
      trafficOnly,
    }];
  });
}

function locations(value: unknown): ServiceOptions["regions"] {
  if (!value || typeof value !== "object") return {};
  const out: ServiceOptions["regions"] = {};
  for (const [country, rows] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(rows)) continue;
    out[country] = rows.flatMap((row) => {
      if (!row || typeof row !== "object") return [];
      const item = row as { id?: unknown; label?: unknown; region?: unknown; isps?: unknown };
      if (typeof item.id !== "string") return [];
      return [{
        id: item.id,
        label: typeof item.label === "string" ? item.label : item.id,
        region: typeof item.region === "string" ? item.region : undefined,
        isps: Array.isArray(item.isps) ? item.isps.filter((id): id is string => typeof id === "string") : undefined,
      }];
    });
  }
  return out;
}

export async function fetchOptions(serviceId: string, planId?: string): Promise<ServiceOptions> {
  const safeId = encodeURIComponent(serviceId);
  const body = await supplierRequest(`/v2/order/${safeId}`, {
    method: "POST",
    body: planId ? { planId } : {},
  }) as Record<string, unknown>;
  const countries = Array.isArray(body.countries) ? body.countries.filter((item): item is string => typeof item === "string") : [];
  const periods = body.periods && typeof body.periods === "object"
    ? ((body.periods as { months?: unknown }).months)
    : undefined;
  const packages = Array.isArray(body.packages)
    ? body.packages.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const pkg = item as { id?: unknown; name?: unknown };
      if (typeof pkg.id !== "string" && typeof pkg.id !== "number") return [];
      const id = String(pkg.id);
      return [{ id, name: typeof pkg.name === "string" ? pkg.name : id }];
    })
    : [];
  const monthList = Array.isArray(periods) ? periods.filter((item): item is number => typeof item === "number") : [];
  const trafficOnly = countries.length === 0 && packages.length === 0 && monthList.length === 0;
  return emptyOptions({
    serviceId,
    source: "live",
    countries,
    regions: locations(body.regions),
    cities: locations(body.cities),
    isps: locations(body.isps) as ServiceOptions["isps"],
    periods: monthList,
    packages,
    trafficOnly,
  });
}

export async function fetchPrice(serviceId: string, body: Record<string, unknown>): Promise<{ amount: string; currency: string }> {
  const payload = await supplierRequest(`/v2/order/${encodeURIComponent(serviceId)}/price`, { method: "POST", body });
  const record = payload as { finalPrice?: unknown; currency?: unknown };
  const amount = moneyField(record?.finalPrice);
  if (!amount) throw new SupplierError("The reseller did not return a price.", 502);
  const currency = typeof record.currency === "string" && /^[A-Za-z]{3}$/.test(record.currency) ? record.currency.toUpperCase() : "USD";
  return { amount, currency };
}

export async function executeOrder(serviceId: string, body: Record<string, unknown>): Promise<{ id: string; totalPrice: string | null; raw: unknown }> {
  const payload = await supplierRequest(`/v2/order/${encodeURIComponent(serviceId)}/execute`, {
    method: "POST",
    body: { ...body, autoExtend: { isEnabled: false } },
  });
  const record = payload as { id?: unknown; totalPrice?: unknown };
  if (typeof record?.id !== "string" && typeof record?.id !== "number") {
    throw new SupplierError("The reseller did not return an order id.", 502);
  }
  return { id: String(record.id), totalPrice: moneyField(record.totalPrice), raw: payload };
}

export async function fetchOrderProxies(orderId: string): Promise<unknown[]> {
  const payload = await supplierRequest(`/orders/${encodeURIComponent(orderId)}/proxies`);
  return Array.isArray(payload) ? payload : [];
}

export async function fetchProxy(id: string): Promise<unknown> {
  return supplierRequest(`/proxies/${encodeURIComponent(id)}`);
}

export async function fetchBalance(): Promise<string | null> {
  const payload = await supplierRequest("/account/balance") as { balance?: unknown };
  if (typeof payload?.balance === "number") return String(payload.balance);
  if (typeof payload?.balance === "string") return payload.balance;
  return null;
}

export async function extendPeriod(id: string, periodInMonths: number): Promise<unknown> {
  return supplierRequest(`/proxies/${encodeURIComponent(id)}/extend-period`, {
    method: "POST",
    body: { periodInMonths },
  });
}

export async function extendPrice(id: string, periodInMonths: number): Promise<string> {
  const payload = await supplierRequest(`/proxies/${encodeURIComponent(id)}/period-extension-price`, {
    method: "POST",
    body: { periodInMonths },
  }) as { finalPrice?: unknown };
  const amount = moneyField(payload?.finalPrice);
  if (!amount) throw new SupplierError("The reseller did not return an extension price.", 502);
  return amount;
}

export async function buyBandwidth(id: string, bandwidth: number): Promise<unknown> {
  return supplierRequest(`/proxies/${encodeURIComponent(id)}/buy-bandwidth`, {
    method: "POST",
    body: { bandwidth },
  });
}

export async function bandwidthPrice(id: string, bandwidth: number): Promise<string> {
  const payload = await supplierRequest(`/proxies/${encodeURIComponent(id)}/bandwidth-price`, {
    method: "POST",
    body: { bandwidth },
  }) as { finalPrice?: unknown };
  const amount = moneyField(payload?.finalPrice);
  if (!amount) throw new SupplierError("The reseller did not return a bandwidth price.", 502);
  return amount;
}

export async function whitelistIps(id: string, ips: string[]): Promise<unknown> {
  return supplierRequest(`/proxies/${encodeURIComponent(id)}/whitelist-ip`, { method: "POST", body: { ips } });
}

export async function rotateIp(id: string): Promise<void> {
  await supplierRequest(`/proxies/${encodeURIComponent(id)}/rotate-ip`, { method: "POST" });
}

export async function protocolOptions(id: string): Promise<{ current: string | null; available: string[] }> {
  const payload = await supplierRequest(`/proxies/${encodeURIComponent(id)}/change-protocol`) as {
    currentType?: unknown;
    availableTypes?: unknown;
  };
  return {
    current: typeof payload?.currentType === "string" ? payload.currentType : null,
    available: Array.isArray(payload?.availableTypes) ? payload.availableTypes.filter((item): item is string => typeof item === "string") : [],
  };
}

export async function changeProtocol(id: string, newType: string): Promise<void> {
  await supplierRequest(`/proxies/${encodeURIComponent(id)}/change-protocol`, { method: "POST", body: { newType } });
}

export async function authOptions(id: string): Promise<{ current: string | null; available: string[] }> {
  const payload = await supplierRequest(`/proxies/${encodeURIComponent(id)}/change-authentication-type`) as {
    currentAuthenticationType?: unknown;
    availableAuthenticationTypes?: unknown;
  };
  return {
    current: typeof payload?.currentAuthenticationType === "string" ? payload.currentAuthenticationType : null,
    available: Array.isArray(payload?.availableAuthenticationTypes)
      ? payload.availableAuthenticationTypes.filter((item): item is string => typeof item === "string")
      : [],
  };
}

export async function changeAuth(id: string, newAuthType: string, ips: string[]): Promise<void> {
  await supplierRequest(`/proxies/${encodeURIComponent(id)}/change-authentication-type`, {
    method: "POST",
    body: { newAuthType, ips },
  });
}

export async function setAutoExtend(id: string, enabled: boolean): Promise<void> {
  await supplierRequest(`/proxies/${encodeURIComponent(id)}/auto-extend/${enabled ? "enable" : "disable"}`, { method: "POST" });
}
