import { moneyEqual } from "@/lib/money";

export type DepositDecision = "post" | "duplicate" | "hold" | "reject";

export function decideDeposit(
  current: { status: string; amount: string; currency: string } | null,
  paid: { paid: boolean; amount: string; currency: string },
): DepositDecision {
  if (!current) return "reject";
  if (current.status === "POSTED") return "duplicate";
  // checkout.expired is not final: a bank transfer can still settle afterwards.
  if (current.status !== "PENDING" && current.status !== "EXPIRED") return "reject";
  if (!paid.paid) return "reject";
  if (!moneyEqual(current.amount, paid.amount) || current.currency.toUpperCase() !== paid.currency.toUpperCase()) {
    return "hold";
  }
  return "post";
}
