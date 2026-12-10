import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decideProductPayment } from "./decision";

const priced = {
  owned: false,
  method: "wallet" as const,
  bachsReady: true,
  walletCurrency: "NGN",
  productCurrency: "NGN",
  balance: "150000.00",
  amount: "100000.00",
};

describe("product payment decisions", () => {
  it("grants a course from a wallet that can cover the price", () => {
    assert.equal(decideProductPayment(priced), "grant");
  });

  it("does not sell a product the customer already owns", () => {
    assert.equal(decideProductPayment({ ...priced, owned: true, method: "card" }), "owned");
  });

  it("opens Bachs checkout for a card payment", () => {
    assert.equal(decideProductPayment({ ...priced, method: "card" }), "checkout");
  });

  it("refuses a card payment when Bachs is not configured", () => {
    assert.equal(decideProductPayment({ ...priced, method: "card", bachsReady: false }), "closed");
  });

  it("asks for a top-up when the wallet is short", () => {
    assert.equal(decideProductPayment({ ...priced, balance: "500.00" }), "short");
  });

  it("does not spend an NGN wallet on a USD product", () => {
    assert.equal(decideProductPayment({ ...priced, productCurrency: "USD" }), "currency");
  });

  it("does not open a USD wallet just to fail a card-priced product", () => {
    assert.equal(decideProductPayment({ ...priced, walletCurrency: null, balance: null, productCurrency: "USD" }), "currency");
  });
});
