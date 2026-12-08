// Decimal money as scaled integers. Supplier quotes and card charges stay
// strings so float rounding never changes what the customer is asked to pay.
// BigInt() is used instead of literals because the project targets ES2017.

const SCALE = BigInt(1000000);
const ZERO = BigInt(0);
const TWO = BigInt(2);
const HUNDRED = BigInt(100);

export function parseMoney(value: string): bigint {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(trimmed)) {
    throw new Error("Invalid amount");
  }
  const [whole, frac = ""] = trimmed.split(".");
  if (whole.length > 12) throw new Error("Amount is too large");
  const digits = (frac + "000000").slice(0, 6);
  return BigInt(whole) * SCALE + BigInt(digits);
}

export function formatScaled(value: bigint, decimals = 2): string {
  if (value < ZERO) return `-${formatScaled(-value, decimals)}`;
  const factor = BigInt(10) ** BigInt(decimals);
  const microPerUnit = SCALE / factor;
  const rounded = value + microPerUnit / TWO;
  const units = rounded / microPerUnit;
  if (decimals === 0) return units.toString();
  const whole = units / factor;
  const frac = (units % factor).toString().padStart(decimals, "0");
  return `${whole}.${frac}`;
}

export function moneyEqual(left: string, right: string): boolean {
  try {
    return formatScaled(parseMoney(left)) === formatScaled(parseMoney(right));
  } catch {
    return false;
  }
}

export function multiplyMoney(amount: string, times: number): string {
  if (!Number.isInteger(times) || times < 0 || times > 10000) {
    throw new Error("Invalid multiplier");
  }
  return formatScaled(parseMoney(amount) * BigInt(times));
}

export function discountPercent(amount: string, percentOff: string): string {
  const keep = HUNDRED * SCALE - parseMoney(percentOff);
  if (keep < ZERO) throw new Error("Invalid discount");
  return formatScaled((parseMoney(amount) * keep) / (HUNDRED * SCALE));
}

export function moneyMul(left: string, right: string): string {
  return formatScaled((parseMoney(left) * parseMoney(right)) / SCALE);
}

export function moneySub(left: string, right: string): string {
  return formatScaled(parseMoney(left) - parseMoney(right));
}

export function moneyAdd(left: string, right: string): string {
  return formatScaled(parseMoney(left) + parseMoney(right));
}

export type MarkupInput = {
  supplierCost: string;
  fxRate: string;
  markupPercent: string;
  markupFixed: string;
  applyFx: boolean;
};

// Selling price = converted supplier cost × (1 + percent/100) + fixed amount.
// FX is skipped when the supplier currency and the payment currency match.
export function applyMarkup(input: MarkupInput): { convertedCost: string; sellAmount: string; fxRate: string } {
  const fxRate = input.applyFx ? input.fxRate : "1";
  const converted = (parseMoney(input.supplierCost) * parseMoney(fxRate)) / SCALE;
  const percent = parseMoney(input.markupPercent);
  const withPercent = (converted * (HUNDRED * SCALE + percent)) / (HUNDRED * SCALE);
  const sell = withPercent + parseMoney(input.markupFixed);
  if (sell < ZERO) throw new Error("Selling price cannot be negative");
  return {
    convertedCost: formatScaled(converted),
    sellAmount: formatScaled(sell),
    fxRate,
  };
}
