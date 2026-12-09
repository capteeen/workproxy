import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePlans } from "./retail";

describe("retail number prices", () => {
  it("starts from the naira plan prices, not a supplier cost", () => {
    const plans = resolvePlans(null, {});
    assert.deepEqual(plans.map((plan) => [plan.id, plan.amount, plan.currency]), [
      ["1", "6000.00", "NGN"],
      ["3", "16000.00", "NGN"],
      ["6", "30000.00", "NGN"],
      ["12", "55000.00", "NGN"],
    ]);
  });

  it("uses a database amount until an env override is set", () => {
    const stored = [{
      id: "1",
      label: "Monthly plan",
      amount: "7500.00",
      currency: "NGN",
      durationText: "/1 month",
      features: ["Calls and texts"],
    }];
    assert.equal(resolvePlans(stored, {})[0]?.amount, "7500.00");
    assert.equal(resolvePlans(stored, { NUMBERS_PRICE_1: "8000" })[0]?.amount, "8000.00");
    assert.equal(resolvePlans(stored, { NUMBERS_PRICE_CURRENCY: "usd" })[0]?.currency, "USD");
  });
});
