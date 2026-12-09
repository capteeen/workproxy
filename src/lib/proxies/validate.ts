import { HttpError } from "@/lib/http";
import type { OrderDraft, Plan, ServiceOptions } from "@/lib/proxies/types";

function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > max) throw new HttpError(400, "One of the options is too long.");
  return trimmed;
}

function whole(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number)) throw new HttpError(400, "Use a whole number.");
  return number;
}

export function parseDraft(input: unknown): OrderDraft {
  if (!input || typeof input !== "object") throw new HttpError(400, "Missing order details.");
  const body = input as Record<string, unknown>;
  const serviceId = text(body.serviceId, 64) ?? "";
  if (!/^[a-z0-9-]{1,64}$/.test(serviceId)) throw new HttpError(400, "Unknown proxy type.");
  const draft: OrderDraft = { serviceId };
  const planId = text(body.planId, 64);
  if (planId) {
    if (!/^[a-z0-9-]{1,64}$/.test(planId)) throw new HttpError(400, "Unknown plan.");
    draft.planId = planId;
  }
  const packageId = text(body.packageId, 32);
  if (packageId) {
    if (!/^[a-zA-Z0-9-]{1,32}$/.test(packageId)) throw new HttpError(400, "Unknown package.");
    draft.packageId = packageId;
  }
  const country = text(body.country, 2);
  if (country) {
    if (!/^[A-Za-z]{2}$/.test(country)) throw new HttpError(400, "Choose a country from the list.");
    draft.country = country.toUpperCase();
  }
  const region = text(body.region, 80);
  if (region) draft.region = region;
  const city = text(body.city, 80);
  if (city) draft.city = city;
  const ispId = text(body.ispId, 80);
  if (ispId) {
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(ispId)) throw new HttpError(400, "Unknown network.");
    draft.ispId = ispId;
  }
  const quantity = whole(body.quantity);
  if (quantity !== undefined) draft.quantity = quantity;
  const periodMonths = whole(body.periodMonths);
  if (periodMonths !== undefined) draft.periodMonths = periodMonths;
  const traffic = whole(body.traffic);
  if (traffic !== undefined) draft.traffic = traffic;
  return draft;
}

export function assertDraft(draft: OrderDraft, options: ServiceOptions, plans: Plan[]): void {
  if (plans.length > 0) {
    if (!draft.planId || !plans.some((plan) => plan.id === draft.planId)) {
      throw new HttpError(400, "Choose a plan.");
    }
  }
  if (options.packages.length > 0) {
    if (!draft.packageId || !options.packages.some((item) => item.id === draft.packageId)) {
      throw new HttpError(400, "Choose a package.");
    }
  }
  if (options.trafficOnly) {
    if (!draft.traffic || draft.traffic < 1 || draft.traffic > 1000) {
      throw new HttpError(400, "Choose bandwidth from 1 to 1000 GB.");
    }
  } else if (!options.packages.length) {
    if (!draft.quantity || draft.quantity < 1 || draft.quantity > 100) {
      throw new HttpError(400, "Quantity must be from 1 to 100.");
    }
    if (options.periods.length > 0 && (!draft.periodMonths || !options.periods.includes(draft.periodMonths))) {
      throw new HttpError(400, "Choose a listed period.");
    }
  } else if (options.periods.length > 0 && draft.periodMonths && !options.periods.includes(draft.periodMonths)) {
    throw new HttpError(400, "Choose a listed period.");
  }
  if (options.countries.length > 0) {
    if (!draft.country || !options.countries.includes(draft.country)) {
      throw new HttpError(400, "Choose a country from the list.");
    }
  }
  if (draft.region) {
    const regions = options.regions[draft.country ?? ""] ?? [];
    if (regions.length > 0 && !regions.some((region) => region.id === draft.region)) {
      throw new HttpError(400, "That region is not available in this country.");
    }
  }
  if (draft.city) {
    const cities = (options.cities[draft.country ?? ""] ?? []).filter((city) => !draft.region || city.region === draft.region || !city.region);
    if (cities.length > 0 && !cities.some((city) => city.id === draft.city)) {
      throw new HttpError(400, "That city is not available for this location.");
    }
  }
  if (draft.ispId) {
    const isps = options.isps[draft.country ?? ""] ?? [];
    if (isps.length > 0 && !isps.some((isp) => isp.id === draft.ispId)) {
      throw new HttpError(400, "That network is not available in this country.");
    }
  }
}

export function supplierOrderBody(draft: OrderDraft, autoExtend = false): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (draft.planId) body.planId = draft.planId;
  if (draft.packageId) body.packageId = draft.packageId;
  if (!draft.packageId && draft.quantity && draft.traffic === undefined) body.quantity = draft.quantity;
  if (draft.country) body.country = draft.country;
  if (draft.region) body.region = draft.region;
  if (draft.city) body.city = draft.city;
  if (draft.ispId) body.ispId = draft.ispId;
  if (draft.periodMonths) body.period = { unit: "months", value: draft.periodMonths };
  if (draft.traffic) body.traffic = draft.traffic;
  if (autoExtend) body.autoExtend = { isEnabled: false };
  return body;
}
