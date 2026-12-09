import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decideDeposit } from "./decision";

const pending = { status: "PENDING", amount: "5000.00", currency: "NGN" };

describe("deposit decisions", () => {
  it("posts a verified payment that matches the pending deposit", () => {
    assert.equal(decideDeposit(pending, { paid: true, amount: "5000.00", currency: "NGN" }), "post");
  });

  it("does not credit a deposit that was already posted", () => {
    assert.equal(decideDeposit({ ...pending, status: "POSTED" }, { paid: true, amount: "5000.00", currency: "NGN" }), "duplicate");
  });

  it("holds a payment whose amount does not match", () => {
    assert.equal(decideDeposit(pending, { paid: true, amount: "1000.00", currency: "NGN" }), "hold");
  });

  it("rejects an unpaid session", () => {
    assert.equal(decideDeposit(pending, { paid: false, amount: "5000.00", currency: "NGN" }), "reject");
  });

  it("posts a verified payment that arrives after the checkout expired", () => {
    assert.equal(decideDeposit({ ...pending, status: "EXPIRED" }, { paid: true, amount: "5000.00", currency: "NGN" }), "post");
  });
});
