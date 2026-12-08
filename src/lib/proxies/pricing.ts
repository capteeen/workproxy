import "server-only";
import { prisma } from "@/lib/prisma";
import { applyMarkup, formatScaled, parseMoney } from "@/lib/money";
import {
  DEFAULT_CURRENCY,
  DEFAULT_FX_RATE,
  DEFAULT_MARKUP_FIXED,
  DEFAULT_MARKUP_PERCENT,
  readEnv,
  supplierConfigured,
} from "@/lib/billing/config";
import { cacheGet, cacheSet, catalogueTtl } from "@/lib/proxies/cache";
import { FALLBACK_SERVICES, fallbackOptions, plansFor, sampleSupplierUsd } from "@/lib/proxies/catalogue";
import { fetchOptions, fetchPrice, fetchServices } from "@/lib/proxies/supplier";
import { supplierOrderBody } from "@/lib/proxies/validate";
import type { CatalogueResponse, OrderDraft, Quote, ServiceCard, ServiceOptions } from "@/lib/proxies/types";
import { checkoutMode } from "@/lib/billing/config";

export type PricingPolicy = {
  markupPercent: string;
  markupFixed: string;
  fxRate: string;
  currency: string;
  source: "admin" | "environment";
};

function validPercent(value: string | undefined): string | null {
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const number = Number(value);
  if (number < 0 || number > 500) return null;
  return value;
}

function validMoney(value: string | undefined): string | null {
  if (!value || !/^\d+(\.\d{1,2})?$/.test(value)) return null;
  return formatScaled(parseMoney(value));
}

function validFx(value: string | undefined): string | null {
  if (!value || !/^\d+(\.\d{1,6})?$/.test(value)) return null;
  if (parseMoney(value) <= BigInt(0)) return null;
  return value;
}

function validCurrency(value: string | undefined): string | null {
  if (!value || !/^[A-Za-z]{3}$/.test(value)) return null;
  return value.toUpperCase();
}

function environmentPolicy(): PricingPolicy {
  return {
    markupPercent: validPercent(readEnv("PROXY_MARKUP_PERCENT")) ?? DEFAULT_MARKUP_PERCENT,
    markupFixed: validMoney(readEnv("PROXY_MARKUP_FIXED")) ?? DEFAULT_MARKUP_FIXED,
    fxRate: validFx(readEnv("PROXY_FX_RATE")) ?? DEFAULT_FX_RATE,
    currency: validCurrency(readEnv("PROXY_PRICE_CURRENCY")) ?? DEFAULT_CURRENCY,
    source: "environment",
  };
}

export async function getPricingPolicy(): Promise<PricingPolicy> {
  const fallback = environmentPolicy();
  try {
    const row = await prisma.proxyShopSetting.findUnique({ where: { id: "default" } });
    if (!row) return fallback;
    return {
      markupPercent: validPercent(row.markupPercent) ?? fallback.markupPercent,
      markupFixed: validMoney(row.markupFixed) ?? fallback.markupFixed,
      fxRate: validFx(row.fxRate) ?? fallback.fxRate,
      currency: validCurrency(row.currency) ?? fallback.currency,
      source: "admin",
    };
  } catch {
    return fallback;
  }
}

export async function savePricingPolicy(input: PricingPolicy): Promise<void> {
  const data = {
    markupPercent: input.markupPercent,
    markupFixed: input.markupFixed,
    fxRate: input.fxRate,
    currency: input.currency,
  };
  await prisma.proxyShopSetting.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });
}

export async function loadCatalogue(): Promise<{ source: CatalogueResponse["source"]; services: ServiceCard[]; notice: string | null }> {
  if (!supplierConfigured()) {
    return {
      source: "sample",
      services: FALLBACK_SERVICES,
      notice: "Reseller API keys are not configured. The types and prices below are samples, not live quotes.",
    };
  }
  const cached = cacheGet<ServiceCard[]>("services:v2");
  if (cached) return { source: "cache", services: cached, notice: null };
  try {
    const services = await fetchServices();
    cacheSet("services:v2", services, catalogueTtl());
    return { source: "live", services, notice: null };
  } catch {
    return {
      source: "sample",
      services: FALLBACK_SERVICES,
      notice: "The live catalogue could not be loaded. Showing the sample catalogue instead.",
    };
  }
}

export async function loadOptions(serviceId: string, planId?: string): Promise<ServiceOptions> {
  if (!supplierConfigured()) return fallbackOptions(serviceId, planId);
  const key = `options:${serviceId}:${planId ?? ""}`;
  const cached = cacheGet<ServiceOptions>(key);
  if (cached) return { ...cached, source: "cache" };
  try {
    const options = await fetchOptions(serviceId, planId);
    cacheSet(key, options, catalogueTtl());
    return options;
  } catch {
    return fallbackOptions(serviceId, planId);
  }
}

export async function quoteDraft(draft: OrderDraft): Promise<Quote & { supplierCost: string; fxRate: string; markupPercent: string; markupFixed: string }> {
  const policy = await getPricingPolicy();
  let supplierCost = "0.00";
  let supplierCurrency = "USD";
  let sample = false;
  let documentedSample = false;
  if (!supplierConfigured()) {
    const sampleQuote = sampleSupplierUsd(draft);
    supplierCost = sampleQuote.amount;
    documentedSample = sampleQuote.documented;
    sample = true;
  } else {
    const key = `price:${JSON.stringify(draft)}`;
    const cached = cacheGet<{ amount: string; currency: string }>(key);
    const live = cached ?? await fetchPrice(draft.serviceId, supplierOrderBody(draft));
    if (!cached) cacheSet(key, live, 120_000);
    supplierCost = live.amount;
    supplierCurrency = live.currency;
  }
  const priced = applyMarkup({
    supplierCost,
    fxRate: policy.fxRate,
    markupPercent: policy.markupPercent,
    markupFixed: policy.markupFixed,
    applyFx: supplierCurrency !== policy.currency,
  });
  const mode = checkoutMode();
  return {
    sellAmount: priced.sellAmount,
    currency: policy.currency,
    supplierCurrency,
    supplierCost,
    fxRate: priced.fxRate,
    markupPercent: policy.markupPercent,
    markupFixed: policy.markupFixed,
    sample,
    documentedSample,
    notice: sample
      ? documentedSample
        ? "Sample price from the published API examples, converted with the configured rate. It is not a live quote."
        : "Sample estimate. Live reseller pricing is unavailable until the API keys are configured."
      : mode.reason,
  };
}

export function serviceLabel(services: ServiceCard[], serviceId: string): ServiceCard | undefined {
  return services.find((service) => service.id === serviceId) ?? FALLBACK_SERVICES.find((service) => service.id === serviceId);
}

export { plansFor };
