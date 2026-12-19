import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MASTERCLASS_PRODUCT_ID } from "@/lib/academy/course";
import {
  CV_PRICE_AMOUNT,
  CV_PRICE_CURRENCY,
  CV_PRODUCT_ID,
  CV_PROMO_BONUS_CREDITS,
  CV_TOTAL_CREDITS_PER_PURCHASE,
  computeCvCredits,
} from "@/lib/cv/payment";
import { COMPARE_AT_PRICE, percentOff, priceOfferView } from "./compare-at";

describe("compare-at prices", () => {
  it("keeps the master class regular price in one constant", () => {
    assert.equal(COMPARE_AT_PRICE[MASTERCLASS_PRODUCT_ID]?.amount, "50000.00");
    assert.equal(COMPARE_AT_PRICE[MASTERCLASS_PRODUCT_ID]?.currency, "NGN");
    assert.equal(COMPARE_AT_PRICE["dispatch-bible"]?.amount, "50000.00");
    assert.equal(COMPARE_AT_PRICE["dispatch-bible"]?.currency, "NGN");
    const dispatchOffer = priceOfferView("30000.00", "NGN", "dispatch-bible");
    assert.equal(dispatchOffer.percent, 40);
    assert.match(dispatchOffer.label, /30,000/);
    assert.match(dispatchOffer.compareLabel ?? "", /50,000/);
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

  it("prices CV tailoring at ₦5,000 with 3 free promo bonus credits (4 total)", () => {
    assert.equal(CV_PRICE_AMOUNT, "5000.00");
    assert.equal(CV_PRICE_CURRENCY, "NGN");
    assert.equal(CV_PROMO_BONUS_CREDITS, 3);
    assert.equal(CV_TOTAL_CREDITS_PER_PURCHASE, 4);
    const offer = priceOfferView(CV_PRICE_AMOUNT, CV_PRICE_CURRENCY, CV_PRODUCT_ID);
    assert.equal(offer.compareLabel, null);
    assert.equal(offer.percent, null);
    assert.match(offer.label, /5,000/);

    const unpaid = computeCvCredits(0, 0);
    assert.equal(unpaid.owned, false);
    assert.equal(unpaid.remainingCredits, 0);

    const fresh = computeCvCredits(1, 0);
    assert.equal(fresh.owned, true);
    assert.equal(fresh.bonusCredits, 3);
    assert.equal(fresh.totalCredits, 4);
    assert.equal(fresh.remainingCredits, 4);

    const afterOne = computeCvCredits(1, 1);
    assert.equal(afterOne.remainingCredits, 3);

    const exhausted = computeCvCredits(1, 5);
    assert.equal(exhausted.remainingCredits, 0);
  });
});
