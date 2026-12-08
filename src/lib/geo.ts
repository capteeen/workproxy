const NAMES: Record<string, string> = {
  AE: "United Arab Emirates", AU: "Australia", BR: "Brazil", CA: "Canada", DE: "Germany",
  ES: "Spain", FR: "France", GB: "United Kingdom", HK: "Hong Kong", IE: "Ireland",
  IN: "India", IT: "Italy", JP: "Japan", NG: "Nigeria", NL: "Netherlands", PL: "Poland",
  SE: "Sweden", SG: "Singapore", US: "United States", ZA: "South Africa",
};

export function countryName(code: string): string {
  const upper = code.toUpperCase();
  return NAMES[upper] ?? upper;
}

export function flagEmoji(code: string): string {
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🌐";
  return String.fromCodePoint(...[...upper].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65));
}

export function formatMoney(amount: string, currency: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${amount} ${currency}`;
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function firstName(name: string | null | undefined, email?: string | null): string {
  const source = name?.trim() || email?.split("@")[0] || "there";
  return source.split(/\s+/)[0] ?? "there";
}
