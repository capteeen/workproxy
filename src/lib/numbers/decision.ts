// Whether a number purchase may debit the wallet.
// A missing supplier never charges. A failed or paperwork-blocked provision
// never charges. Only an active number is paid from the wallet.

export type ProvisionState = "not_configured" | "active" | "paperwork" | "unavailable" | "failed";

export type ChargeDecision =
  | { action: "demo"; charge: false; status: "PENDING_SETUP"; paymentStatus: "NOT_CHARGED"; demo: true }
  | { action: "activate"; charge: true; status: "ACTIVE"; paymentStatus: "PAID"; demo: false }
  | { action: "stop"; charge: false };

export function decidePurchase(input: { supplierConfigured: boolean; provision: ProvisionState }): ChargeDecision {
  if (!input.supplierConfigured) {
    return { action: "demo", charge: false, status: "PENDING_SETUP", paymentStatus: "NOT_CHARGED", demo: true };
  }
  if (input.provision === "active") {
    return { action: "activate", charge: true, status: "ACTIVE", paymentStatus: "PAID", demo: false };
  }
  return { action: "stop", charge: false };
}
