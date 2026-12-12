export type SupplierId = "signalwire" | "didhub" | "zernio";

export type Paperwork = "none" | "required" | "unknown";

export type InboundMessage = {
  id: string;
  from: string;
  to: string;
  body: string;
  receivedAt: string;
};

export type InventoryNumber = {
  display: string;
  e164: string | null;
  country: string;
  locality: string | null;
  voice: boolean;
  sms: boolean;
  paperwork: Paperwork;
  supplierMonthly: string | null;
  supplierCurrency: string | null;
  selectToken: string | null;
};

export type SupplierQuote = {
  known: boolean;
  monthlyAmount: string | null;
  currency: string | null;
  paperwork: Paperwork;
};

export type ProvisionResult =
  | {
      ok: true;
      e164: string;
      supplierNumberId: string;
      status: "active";
      supplierMonthly: string | null;
      supplierCurrency: string | null;
    }
  | {
      ok: false;
      reason: "not_configured" | "paperwork" | "unavailable" | "supplier_error";
      message: string;
    };

export type NumberDetails = {
  e164: string | null;
  status: string;
  voice: boolean;
  sms: boolean;
};

// Shared adapter. Adding a supplier means implementing this and registering
// it in the country router. The purchase flow does not change.
export interface NumberSupplier {
  readonly id: SupplierId;
  configured(): boolean;
  search(input: { country: string; limit?: number }): Promise<InventoryNumber[]>;
  price(input: { country: string }): Promise<SupplierQuote>;
  buy(input: { country: string; reference: string }): Promise<ProvisionResult>;
  details(input: { supplierNumberId?: string | null; e164?: string | null }): Promise<NumberDetails>;
  messages?(input: { e164: string; since?: Date | null; until?: Date | null; limit?: number }): Promise<InboundMessage[]>;
  release?(input: { supplierNumberId: string }): Promise<{ ok: boolean; held?: boolean }>;
}
