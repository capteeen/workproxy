// Country → supplier routing for virtual numbers.
//
// Built-in defaults:
//   GB (and UK) → didhub
//   US, CA      → zernio
//   every other foreign country → NUMBERS_SUPPLIER_DEFAULT, or zernio
//
// Nigerian numbers (NG) are never offered.
//
// Change one country without editing code:
//   NUMBERS_SUPPLIER_GB=didhub
//   NUMBERS_SUPPLIER_US=zernio
//   NUMBERS_SUPPLIER_CA=zernio
//   NUMBERS_SUPPLIER_DE=didhub
// A per-country variable wins over everything else.
//
// Or set several at once:
//   NUMBERS_SUPPLIER_MAP={"AU":"didhub","DE":"didhub"}
//
// Change the fallback for countries that are not listed above:
//   NUMBERS_SUPPLIER_DEFAULT=didhub
//
// Which countries appear in the picker:
//   NUMBERS_COUNTRIES=US,GB,CA,AU
// NG is dropped even if it is listed there.

import { signalwireConfiguredInEnv } from "@/lib/numbers/signalwire-helpers";

export const SUPPLIER_IDS = ["signalwire", "didhub", "zernio"] as const;
export type SupplierId = (typeof SUPPLIER_IDS)[number];

export const DEFAULT_OFFERED = [
  "US", "GB", "CA", "AU", "DE", "FR", "NL", "IE", "ES", "IT", "SE", "SG", "AE", "BR", "PL", "HK", "JP", "ZA",
] as const;

const BUILTIN_ROUTES: Record<string, SupplierId> = {
  GB: "didhub",
  US: "zernio",
  CA: "zernio",
};

type Env = Record<string, string | undefined>;

export function normalizeCountry(input: string): string | null {
  const upper = input.trim().toUpperCase();
  const code = upper === "UK" ? "GB" : upper;
  if (!/^[A-Z]{2}$/.test(code)) return null;
  return code;
}

export function blockedCountry(code: string): boolean {
  return code === "NG";
}

function parseSupplier(value: string | undefined): SupplierId | null {
  if (!value) return null;
  const id = value.trim().toLowerCase();
  if (id === "signalwire" || id === "didhub" || id === "zernio") return id;
  return null;
}

function mapFromEnv(raw: string | undefined): Record<string, SupplierId> {
  if (!raw?.trim()) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const out: Record<string, SupplierId> = {};
  for (const [key, value] of Object.entries(parsed)) {
    const code = normalizeCountry(key);
    const supplier = typeof value === "string" ? parseSupplier(value) : null;
    if (!code || blockedCountry(code) || !supplier) continue;
    out[code] = supplier;
  }
  return out;
}

export function routeCountry(input: string, env: Env = process.env): { country: string; supplierId: SupplierId } {
  const country = normalizeCountry(input);
  if (!country) throw new Error("Choose a country.");
  if (blockedCountry(country)) throw new Error("Nigerian numbers are not offered.");
  const specific = parseSupplier(env[`NUMBERS_SUPPLIER_${country}`]);
  if (env[`NUMBERS_SUPPLIER_${country}`]?.trim() && !specific) {
    throw new Error("That country is not connected to a supported number supplier.");
  }
  if (specific) return { country, supplierId: specific };
  const mapped = mapFromEnv(env.NUMBERS_SUPPLIER_MAP)[country];
  if (mapped) return { country, supplierId: mapped };
  if (env.NUMBERS_SUPPLIER_DEFAULT?.trim() && !parseSupplier(env.NUMBERS_SUPPLIER_DEFAULT)) {
    throw new Error("The default number supplier is not supported.");
  }
  const explicitDefault = parseSupplier(env.NUMBERS_SUPPLIER_DEFAULT);
  const builtin = BUILTIN_ROUTES[country];
  if (signalwireConfiguredInEnv(env)) {
    const legacyConfigured =
      (builtin === "didhub" && Boolean(env.DIDHUB_API_KEY?.trim())) ||
      (builtin === "zernio" && Boolean(env.ZERNIO_API_KEY?.trim()));
    if (!explicitDefault && !legacyConfigured) {
      return { country, supplierId: "signalwire" };
    }
  }
  if (builtin) return { country, supplierId: builtin };
  return { country, supplierId: explicitDefault ?? "zernio" };
}

export function offeredCountryCodes(env: Env = process.env): string[] {
  const raw = env.NUMBERS_COUNTRIES?.trim();
  const source = raw ? raw.split(/[^A-Za-z]+/).filter(Boolean) : [...DEFAULT_OFFERED];
  const seen = new Set<string>();
  const codes: string[] = [];
  for (const item of source) {
    const code = normalizeCountry(item);
    if (!code || blockedCountry(code) || seen.has(code)) continue;
    seen.add(code);
    codes.push(code);
  }
  return codes;
}
