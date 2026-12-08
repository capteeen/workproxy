// Shared billing configuration. The wallet and every product that charges
// through it (proxies today, other services later) read these values.

export const DEFAULT_MARKUP_PERCENT = "30";
export const DEFAULT_MARKUP_FIXED = "0";
// Naira per 1 US dollar. Work Proxy already prices services in naira, while
// the reseller quotes in USD. This starter rate is admin-editable and should
// be confirmed before live payments.
export const DEFAULT_FX_RATE = "1600";
export const DEFAULT_CURRENCY = "NGN";

export function readEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function isProductionRuntime(): boolean {
  const vercel = readEnv("VERCEL_ENV");
  if (vercel) return vercel === "production";
  return process.env.NODE_ENV === "production";
}

export function supplierConfigured(): boolean {
  return Boolean(readEnv("PROXYCHEAP_API_KEY") && readEnv("PROXYCHEAP_API_SECRET"));
}

export function bachsConfigured(): boolean {
  return Boolean(readEnv("BACHS_API_KEY") && readEnv("BACHS_WEBHOOK_SECRET"));
}

// A clearly marked no-card path. Never true in production, and never true when
// it could reach a live card processor or a live reseller balance.
export function testPaymentsAllowed(): boolean {
  return !isProductionRuntime() && !bachsConfigured() && !supplierConfigured();
}

export type CheckoutMode = "bachs" | "test" | "closed";

export function checkoutMode(): { mode: CheckoutMode; reason: string | null } {
  const production = isProductionRuntime();
  const payments = bachsConfigured();
  const supplier = supplierConfigured();
  if (payments && supplier) return { mode: "bachs", reason: null };
  if (testPaymentsAllowed()) {
    return {
      mode: "test",
      reason: "Payment is not configured. This non-production server can continue without charging a card. No live reseller order is placed.",
    };
  }
  if (!payments && !supplier && production) {
    return { mode: "closed", reason: "Card payments are not configured on this server." };
  }
  if (!payments) {
    return { mode: "closed", reason: "Card payments are not configured, so money cannot be added or spent." };
  }
  return {
    mode: "closed",
    reason: "The reseller connection is not configured, so purchases are paused.",
  };
}
