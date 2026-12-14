import { formatMoney } from "@/lib/geo";
import { parseMoney } from "@/lib/money";

/** Regular (pre-discount) prices. The live selling price stays on CatalogProduct. */
export const COMPARE_AT_PRICE: Record<string, { amount: string; currency: string }> = {
  "ai-training-masterclass": { amount: "50000.00", currency: "NGN" },
  "dispatch-bible": { amount: "30000.00", currency: "NGN" },
};

export type PriceOfferView = {
  label: string;
  compareLabel: string | null;
  percent: number | null;
};

export function percentOff(liveAmount: string, compareAmount: string): number | null {
  try {
    const live = parseMoney(liveAmount);
    const compare = parseMoney(compareAmount);
    if (compare <= live) return null;
    const hundred = BigInt(100);
    const two = BigInt(2);
    const pct = ((compare - live) * hundred + compare / two) / compare;
    const value = Number(pct);
    if (!Number.isInteger(value) || value <= 0 || value >= 100) return null;
    return value;
  } catch {
    return null;
  }
}

export function formatListPrice(amount: string, currency: string): string {
  return formatMoney(amount, currency).replace(/\.00$/, "");
}

export function priceOfferView(liveAmount: string, currency: string, productId: string): PriceOfferView {
  const compare = COMPARE_AT_PRICE[productId];
  const sameCurrency = Boolean(compare && compare.currency === currency);
  const percent = sameCurrency && compare ? percentOff(liveAmount, compare.amount) : null;
  return {
    label: formatListPrice(liveAmount, currency),
    compareLabel: sameCurrency && compare && percent != null ? formatListPrice(compare.amount, compare.currency) : null,
    percent,
  };
}
