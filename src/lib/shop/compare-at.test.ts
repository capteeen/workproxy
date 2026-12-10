import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MASTERCLASS_PRODUCT_ID } from "@/lib/academy/course";
import { COMPARE_AT_PRICE, percentOff, priceOfferView } from "./compare-at";

describe("compare-at prices", () => {
  it("keeps the master class regular price in one constant", () => {
    assert.equal(COMPARE_AT_PRICE[MASTERCLASS_PRODUCT_ID]?.amount, "50000.00");
    assert.equal(COMPARE_AT_PRICE[MASTERCLASS_PRODUCT_ID]?.currency, "NGN");
  });

  it("computes the discount from the live catalog amount", () => {
    assert.equal(percentOff("30000.00", "50000.00"), 40);
    assert.equal(percentOff("50000.00", "50000.00"), null);
    assert.equal(percentOff("60000.00", "50000.00"), null);
    const offer = priceOfferView("30000.00", "NGN", MASTERCLASS_PRODUCT_ID);
    assert.equal(offer.percent, 40);
    assert.match(offer.label, /30,000/);
    assert.match(offer.compareLabel ?? "", /50,000/);
    assert.doesNotMatch(`${offer.label} ${offer.compareLabel}`, /250/);
  });
});
