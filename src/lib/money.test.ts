import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyMarkup, discountPercent, moneyEqual, multiplyMoney } from "./money";

describe("money", () => {
  it("adds a 30 percent markup and rounds half up", () => {
    const priced = applyMarkup({
      supplierCost: "3.39",
      fxRate: "1",
      markupPercent: "30",
      markupFixed: "0",
      applyFx: true,
    });
    assert.equal(priced.sellAmount, "4.41");
    assert.equal(priced.convertedCost, "3.39");
  });

  it("converts dollars to naira before the markup", () => {
    const priced = applyMarkup({
      supplierCost: "3.39",
      fxRate: "1600",
      markupPercent: "30",
      markupFixed: "0",
      applyFx: true,
    });
    assert.equal(priced.convertedCost, "5424.00");
    assert.equal(priced.sellAmount, "7051.20");
  });

  it("skips the fx rate when the currencies already match", () => {
    const priced = applyMarkup({
      supplierCost: "3.39",
      fxRate: "1600",
      markupPercent: "0",
      markupFixed: "0",
      applyFx: false,
    });
    assert.equal(priced.sellAmount, "3.39");
    assert.equal(priced.fxRate, "1");
  });

  it("reproduces the published rotating-mobile example", () => {
    assert.equal(discountPercent(multiplyMoney("5.99", 3), "75"), "4.49");
  });

  it("treats equivalent money strings as equal", () => {
    assert.equal(moneyEqual("10", "10.00"), true);
    assert.equal(moneyEqual("10.00", "10.01"), false);
  });
});
