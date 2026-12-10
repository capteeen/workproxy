import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cleanReference, interpretCheckout, type CheckoutSnapshot } from "./paid";

function session(overrides: CheckoutSnapshot = {}): CheckoutSnapshot {
  return {
    status: "completed",
    payment_status: "succeeded",
    amount: "5000.00",
    currency: "NGN",
    reference: "wal_6f1c0b3e-1d2a-4c5b-9e8f-0a1b2c3d4e5f",
    charge: { status: "succeeded", amount: "5000.00", amount_paid: "5000.00", currency: "NGN" },
    ...overrides,
  };
}

describe("paid checkout detection", () => {
  it("credits a retrieved session whose payment succeeded", () => {
    const paid = interpretCheckout(session());
    assert.equal(paid.paid, true);
    assert.equal(paid.pending, false);
    assert.equal(paid.amount, "5000.00");
    assert.equal(paid.currency, "NGN");
    assert.equal(paid.reference, "wal_6f1c0b3e-1d2a-4c5b-9e8f-0a1b2c3d4e5f");
  });

  it("accepts the webhook vocabulary paid on a completed session", () => {
    const paid = interpretCheckout(session({ payment_status: "paid" }));
    assert.equal(paid.paid, true);
    assert.equal(paid.pending, false);
  });

  it("waits until an in-progress checkout is completed", () => {
    const paid = interpretCheckout(session({ status: "open", payment_status: "SUCCEEDED", charge: null }));
    assert.equal(paid.paid, false);
    assert.equal(paid.pending, true);
  });

  it("does not credit no_payment_required, failed, or canceled sessions", () => {
    for (const payment_status of ["no_payment_required", "failed", "canceled", "cancelled"]) {
      const paid = interpretCheckout(session({ payment_status, charge: null }));
      assert.equal(paid.paid, false, payment_status);
      assert.equal(paid.pending, false, payment_status);
    }
  });

  it("does not credit an expired or cancelled checkout", () => {
    for (const status of ["expired", "cancelled", "canceled"]) {
      const paid = interpretCheckout(session({ status, payment_status: null, charge: null }));
      assert.equal(paid.paid, false, status);
      assert.equal(paid.pending, true, status);
    }
  });

  it("retries while the checkout is still open or the payment is in flight", () => {
    const open = interpretCheckout(session({ status: "open", payment_status: null, charge: null }));
    const processing = interpretCheckout(session({ status: "open", payment_status: "processing", charge: { status: "processing" } }));
    const confirming = interpretCheckout(session({ status: "completed", payment_status: "requires_action", charge: { status: "processing" } }));
    assert.equal(open.paid, false);
    assert.equal(open.pending, true);
    assert.equal(processing.pending, true);
    assert.equal(confirming.paid, false);
    assert.equal(confirming.pending, true);
  });

  it("credits a completed session from a succeeded charge when payment_status is absent", () => {
    const paid = interpretCheckout(session({ payment_status: null }));
    assert.equal(paid.paid, true);
  });

  it("does not credit a completed free checkout with no charge", () => {
    const paid = interpretCheckout(session({
      payment_status: null,
      amount: "0.00",
      charge: null,
    }));
    assert.equal(paid.paid, false);
    assert.equal(paid.pending, false);
  });

  it("does not credit a refunded or underpaid charge", () => {
    assert.equal(interpretCheckout(session({ charge: { status: "refunded", amount_paid: "5000.00" } })).paid, false);
    assert.equal(interpretCheckout(session({ charge: { status: "underpaid", amount_paid: "1000.00" } })).paid, false);
  });

  it("credits the requested amount when the customer overpaid", () => {
    const paid = interpretCheckout(session({
      payment_status: "succeeded",
      charge: { status: "overpaid", amount: "5000.00", amount_paid: "5500.00", currency: "ngn" },
    }));
    assert.equal(paid.paid, true);
    assert.equal(paid.amount, "5000.00");
    assert.equal(paid.currency, "NGN");
  });

  it("reports the short amount when an accepted payment does not cover the checkout", () => {
    const short = interpretCheckout(session({
      payment_status: null,
      charge: { status: "accepted", amount: "5000.00", amount_paid: "1000.00" },
    }));
    assert.equal(short.paid, false);
    const covered = interpretCheckout(session({
      payment_status: "succeeded",
      charge: { status: "accepted", amount: "5000.00", amount_paid: "1000.00" },
    }));
    assert.equal(covered.paid, true);
    assert.equal(covered.amount, "1000.00");
  });

  it("credits an accepted payment that covers the requested amount", () => {
    const paid = interpretCheckout(session({
      payment_status: null,
      charge: { status: "accepted", amount: "5000.00", amount_paid: "5000.00" },
    }));
    assert.equal(paid.paid, true);
    assert.equal(paid.amount, "5000.00");
  });
});

describe("return references", () => {
  it("keeps a reference when Bachs appends a second query string", () => {
    assert.equal(cleanReference("wal_abc?checkout_id=chk_123"), "wal_abc");
    assert.equal(cleanReference("ord_abc&checkout_id=chk_123"), "ord_abc");
    assert.equal(cleanReference(null), null);
  });
});
