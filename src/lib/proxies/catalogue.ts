import { discountPercent, multiplyMoney } from "@/lib/money";
import type { LocationOption, OrderDraft, Plan, ServiceCard, ServiceOptions } from "@/lib/proxies/types";

const COUNTRIES = ["US", "GB", "DE", "CA", "FR", "NL", "NG", "AE", "SG", "JP", "AU", "BR", "IE", "ES", "IT", "ZA"];

const RESIDENTIAL_REGIONS: Record<string, LocationOption[]> = {
  US: [
    { id: "Florida", label: "Florida", isps: ["019b6f80-8e91-7b25-a4a9-c28d698b463b"] },
    { id: "New York", label: "New York", isps: ["a38e2deb-c7c3-11ed-89cd-069b3a488940"] },
  ],
};

const RESIDENTIAL_CITIES: Record<string, LocationOption[]> = {
  US: [
    { id: "Miami", label: "Miami", region: "Florida", isps: ["019b6f80-8e91-7b25-a4a9-c28d698b463b"] },
    { id: "New York City", label: "New York City", region: "New York", isps: ["a38e2deb-c7c3-11ed-89cd-069b3a488940"] },
  ],
  DE: [{ id: "Frankfurt am Main", label: "Frankfurt am Main", isps: ["d7186d88-9d7a-11ed-89cd-069b3a488940"] }],
  GB: [{ id: "Dover", label: "Dover", isps: ["abfcf555-1e11-11ed-a3ee-069b3a488940"] }],
};

const RESIDENTIAL_ISPS = {
  US: [
    { id: "a38e2deb-c7c3-11ed-89cd-069b3a488940", label: "Lumen" },
    { id: "019b6f80-8e91-7b25-a4a9-c28d698b463b", label: "Grand Valley Internet" },
  ],
  DE: [{ id: "d7186d88-9d7a-11ed-89cd-069b3a488940", label: "Liberty Global" }],
  GB: [{ id: "abfcf555-1e11-11ed-a3ee-069b3a488940", label: "Pro Marketing Central LLC" }],
};

export const FALLBACK_SERVICES: ServiceCard[] = [
  {
    id: "static-residential-ipv4",
    label: "ISP proxy",
    subtitle: "Also called static residential",
    blurb: "One fixed address that only you use. Apps see a normal home internet line in that country.",
    plans: [
      { id: "basic", label: "Basic" },
      { id: "standard", label: "Dedicated" },
      { id: "premium", label: "Premium" },
    ],
    trafficOnly: false,
  },
  {
    id: "static-datacenter-ipv4",
    label: "Datacenter IPv4",
    subtitle: "Static datacenter",
    blurb: "A fixed datacenter address on IPv4. Steady for tools that need the same IP.",
    plans: [
      { id: "basic", label: "Basic" },
      { id: "standard", label: "Dedicated" },
      { id: "premium", label: "Premium" },
    ],
    trafficOnly: false,
  },
  {
    id: "static-datacenter-ipv6",
    label: "Datacenter IPv6",
    subtitle: "Sold in packages",
    blurb: "IPv6 datacenter addresses in a package, for one month.",
    plans: [],
    trafficOnly: false,
  },
  {
    id: "rotating-residential",
    label: "Rotating residential",
    subtitle: "Traffic in gigabytes",
    blurb: "Residential addresses that rotate. You choose how much traffic to buy.",
    plans: [],
    trafficOnly: true,
  },
  {
    id: "dedicated-mobile",
    label: "Static mobile",
    subtitle: "Dedicated carrier line",
    blurb: "A mobile address on a real carrier line, kept for the period you choose.",
    plans: [{ id: "dedicated", label: "Dedicated" }],
    trafficOnly: false,
  },
  {
    id: "rotating-mobile",
    label: "Rotating mobile",
    subtitle: "Traffic in gigabytes",
    blurb: "Mobile addresses that rotate. You choose how much traffic to buy.",
    plans: [],
    trafficOnly: true,
  },
];

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function fallbackOptions(serviceId: string, planId?: string): ServiceOptions {
  const service = FALLBACK_SERVICES.find((item) => item.id === serviceId);
  const base: ServiceOptions = {
    serviceId,
    source: "sample",
    countries: [],
    regions: {},
    cities: {},
    isps: {},
    periods: [],
    packages: [],
    trafficOnly: service?.trafficOnly ?? false,
  };
  if (!service) return base;
  if (service.id === "static-datacenter-ipv6") {
    return {
      ...base,
      countries: ["FR", "IT"],
      periods: [1],
      packages: [
        { id: "50", name: "50 proxies" },
        { id: "150", name: "150 proxies" },
        { id: "500", name: "500 proxies" },
      ],
    };
  }
  if (service.trafficOnly) return base;
  if (service.id === "static-residential-ipv4") {
    return {
      ...base,
      countries: ["DE", "GB", "US", "CA", "FR", "NL", "NG"],
      regions: RESIDENTIAL_REGIONS,
      cities: RESIDENTIAL_CITIES,
      isps: RESIDENTIAL_ISPS,
      periods: MONTHS,
    };
  }
  return { ...base, countries: COUNTRIES, periods: planId ? MONTHS : MONTHS };
}

// Preview prices in USD. Figures taken from the published API examples are
// marked documented. Anything else is only a stand-in until the live price
// endpoint is configured, and is never used for a real charge.
export function sampleSupplierUsd(draft: OrderDraft): { amount: string; documented: boolean } {
  const months = draft.periodMonths ?? 1;
  const qty = draft.quantity ?? 1;
  if (draft.serviceId === "static-residential-ipv4") {
    return { amount: multiplyMoney(multiplyMoney("3.39", qty), months), documented: draft.planId === "basic" || !draft.planId };
  }
  if (draft.serviceId === "static-datacenter-ipv6") {
    const size = Number(draft.packageId ?? "50");
    return { amount: multiplyMoney("0.40", Number.isFinite(size) ? size : 50), documented: true };
  }
  if (draft.serviceId === "rotating-mobile") {
    const traffic = draft.traffic ?? 1;
    const list = multiplyMoney("5.99", traffic);
    return { amount: discountPercent(list, "75"), documented: true };
  }
  if (draft.serviceId === "rotating-residential") {
    return { amount: multiplyMoney("4.50", draft.traffic ?? 1), documented: false };
  }
  if (draft.serviceId === "dedicated-mobile") {
    return { amount: multiplyMoney(multiplyMoney("8.99", qty), months), documented: false };
  }
  return { amount: multiplyMoney(multiplyMoney("1.79", qty), months), documented: false };
}

export function plansFor(serviceId: string, livePlans?: Plan[]): Plan[] {
  if (livePlans) return livePlans;
  return FALLBACK_SERVICES.find((item) => item.id === serviceId)?.plans ?? [];
}

export function emptyOptions(partial: Partial<ServiceOptions> & { serviceId: string }): ServiceOptions {
  return {
    serviceId: partial.serviceId,
    source: partial.source ?? "live",
    countries: partial.countries ?? [],
    regions: partial.regions ?? {},
    cities: partial.cities ?? {},
    isps: partial.isps ?? {},
    periods: partial.periods ?? [],
    packages: partial.packages ?? [],
    trafficOnly: partial.trafficOnly ?? false,
  };
}
