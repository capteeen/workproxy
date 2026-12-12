import { flagEmoji, countryName } from "@/lib/geo";
import type { CustomerNumber } from "@/lib/numbers/types";

type NumberRow = {
  id: string;
  country: string;
  planLabel: string;
  months: number;
  sellAmount: string;
  sellCurrency: string;
  e164: string | null;
  status: string;
  paymentStatus: string;
  demo: boolean;
  expiresAt: Date | null;
  createdAt: Date;
};

export function toCustomerNumber(row: NumberRow): CustomerNumber {
  const pastExpiry = row.status === "ACTIVE" && Boolean(row.expiresAt && row.expiresAt.getTime() <= Date.now());
  const status: CustomerNumber["status"] =
    row.status === "EXPIRED" || pastExpiry
      ? "EXPIRED"
      : row.status === "ACTIVE"
        ? "ACTIVE"
        : "PENDING_SETUP";
  const paymentStatus = row.paymentStatus === "PAID" || row.paymentStatus === "UNPAID" ? row.paymentStatus : "NOT_CHARGED";
  return {
    id: row.id,
    country: row.country,
    countryName: countryName(row.country),
    flag: flagEmoji(row.country),
    planLabel: row.planLabel,
    months: row.months,
    amount: row.sellAmount,
    currency: row.sellCurrency,
    e164: status === "ACTIVE" || (status === "EXPIRED" && row.paymentStatus === "PAID") ? row.e164 : null,
    status,
    paymentStatus,
    demo: row.demo,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}
