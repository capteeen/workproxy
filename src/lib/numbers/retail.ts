import { formatScaled, parseMoney } from "../money";
import type { ShopPlan } from "@/lib/numbers/types";

// Starting retail prices for Work Proxy. Customers pay these from the wallet.
// They are not DIDHub or Zernio costs. Edit NumberRetailPlan, or set
// NUMBERS_PRICE_1, NUMBERS_PRICE_3, NUMBERS_PRICE_6, NUMBERS_PRICE_12.
// NUMBERS_PRICE_CURRENCY overrides the currency (default NGN, matching the wallet).
// An env amount wins over the database row when that variable is set.

export const DEFAULT_PLANS: ShopPlan[] = [
  {
    id: "1",
    months: 1,
    label: "Monthly plan",
    amount: "6000.00",
    currency: "NGN",
    durationText: "/1 month",
    features: ["1 month of calls and texts", "Local number in the country you pick", "Inbound calls and texts"],
  },
  {
    id: "3",
    months: 3,
    label: "Three months plan",
    amount: "16000.00",
    currency: "NGN",
    durationText: "/3 months",
    features: ["3 months of calls and texts", "Local number in the country you pick", "Inbound calls and texts"],
  },
  {
    id: "6",
    months: 6,
    label: "Six months plan",
    amount: "30000.00",
    currency: "NGN",
    durationText: "/6 months",
    features: ["6 months of calls and texts", "Local number in the country you pick", "Inbound calls and texts"],
  },
  {
    id: "12",
    months: 12,
    label: "12 months plan",
    amount: "55000.00",
    currency: "NGN",
    durationText: "/1 year",
    features: ["1 year of calls and texts", "Local number in the country you pick", "Inbound calls and texts"],
  },
];

export type StoredPlan = {
  id: string;
  label: string;
  amount: string;
  currency: string;
  durationText: string;
  features: string[];
};

type Env = Record<string, string | undefined>;

function cleanAmount(value: string | undefined, fallback: string): string {
  if (!value?.trim()) return fallback;
  try {
    return formatScaled(parseMoney(value.trim()));
  } catch {
    return fallback;
  }
}

export function resolvePlans(stored: StoredPlan[] | null, env: Env = process.env): ShopPlan[] {
  const byId = new Map((stored ?? []).map((row) => [row.id, row]));
  const currencyOverride = env.NUMBERS_PRICE_CURRENCY?.trim().toUpperCase();
  return DEFAULT_PLANS.map((plan) => {
    const row = byId.get(plan.id);
    const features = row?.features?.filter((item) => item.trim().length > 0);
    const amount = cleanAmount(env[`NUMBERS_PRICE_${plan.months}`], cleanAmount(row?.amount, plan.amount));
    const currency = currencyOverride || row?.currency?.trim().toUpperCase() || plan.currency;
    return {
      ...plan,
      label: row?.label?.trim() || plan.label,
      durationText: row?.durationText?.trim() || plan.durationText,
      features: features && features.length > 0 ? features : plan.features,
      amount,
      currency: /^[A-Z]{3}$/.test(currency) ? currency : plan.currency,
    };
  });
}

export function formatPlanPrice(amount: string, currency: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${amount} ${currency}`;
  const whole = Math.abs(value - Math.round(value)) < 0.001;
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${whole ? Math.round(value).toLocaleString("en-NG") : amount}`;
  }
}
