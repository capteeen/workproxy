import { parseMoney } from "@/lib/money";

export type ProductPayDecision = "owned" | "grant" | "checkout" | "short" | "currency" | "closed";

export function decideProductPayment(input: {
  owned: boolean;
  method: "wallet" | "card";
  bachsReady: boolean;
  walletCurrency: string | null;
  productCurrency: string;
  balance: string | null;
  amount: string;
}): ProductPayDecision {
  if (input.owned) return "owned";
  if (input.method === "card") return input.bachsReady ? "checkout" : "closed";
  if (!input.walletCurrency) {
    return input.productCurrency.toUpperCase() === "NGN" ? "short" : "currency";
  }
  if (input.walletCurrency.toUpperCase() !== input.productCurrency.toUpperCase()) {
    return "currency";
  }
  if (input.balance != null) {
    try {
      if (parseMoney(input.balance) < parseMoney(input.amount)) return "short";
    } catch {
      return "short";
    }
  }
  return "grant";
}
