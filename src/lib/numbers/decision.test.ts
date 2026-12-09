import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decidePurchase } from "./decision";

describe("number purchase charging", () => {
  it("does not charge when the supplier is not configured", () => {
    const decision = decidePurchase({ supplierConfigured: false, provision: "not_configured" });
    assert.equal(decision.action, "demo");
    assert.equal(decision.charge, false);
    assert.equal(decision.status, "PENDING_SETUP");
    assert.equal(decision.demo, true);
  });

  it("charges only after an active number is provisioned", () => {
    const decision = decidePurchase({ supplierConfigured: true, provision: "active" });
    assert.equal(decision.action, "activate");
    assert.equal(decision.charge, true);
    assert.equal(decision.paymentStatus, "PAID");
  });

  it("does not charge when provisioning fails or paperwork is required", () => {
    for (const provision of ["paperwork", "unavailable", "failed", "not_configured"] as const) {
      const decision = decidePurchase({ supplierConfigured: true, provision });
      assert.equal(decision.action, "stop");
      assert.equal(decision.charge, false);
    }
  });
});
