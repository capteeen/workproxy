import type { InventoryNumber, NumberDetails, NumberSupplier, ProvisionResult, SupplierId, SupplierQuote } from "@/lib/numbers/suppliers/contract";

// Catalog stand-in used whenever the routed supplier has no API key.
// It never returns a real phone number and never places an order.
export class MockNumberSupplier implements NumberSupplier {
  readonly id: SupplierId;

  constructor(id: SupplierId) {
    this.id = id;
  }

  configured(): boolean {
    return false;
  }

  async search(): Promise<InventoryNumber[]> {
    return [];
  }

  async price(): Promise<SupplierQuote> {
    return { known: false, monthlyAmount: null, currency: null, paperwork: "unknown" };
  }

  async buy(): Promise<ProvisionResult> {
    return {
      ok: false,
      reason: "not_configured",
      message: "The number supplier is not configured.",
    };
  }

  async details(): Promise<NumberDetails> {
    return { e164: null, status: "not_configured", voice: false, sms: false };
  }
}
