import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SignatureError, signSupplierWebhook, verifySupplierWebhook } from "./supplier-webhook";

describe("supplier webhooks", () => {
  it("accepts a signature over the event name, id, and raw body", () => {
    const body = JSON.stringify({ proxyId: 1410379, oldStatus: "ACTIVE", status: "CANCELED" });
    const secret = "test-secret";
    const signature = signSupplierWebhook("proxy.status.changed", "evt_1", body, secret);
    const headers = new Headers({
      "webhook-event": "proxy.status.changed",
      "webhook-id": "evt_1",
      "webhook-signature": signature,
    });
    const verified = verifySupplierWebhook(body, headers, secret);
    assert.equal(verified.event, "proxy.status.changed");
    assert.equal(verified.id, "evt_1");
  });

  it("rejects a body that was changed after signing", () => {
    const secret = "test-secret";
    const signature = signSupplierWebhook("proxy.status.changed", "evt_1", "{\"ok\":true}", secret);
    const headers = new Headers({
      "webhook-event": "proxy.status.changed",
      "webhook-id": "evt_1",
      "webhook-signature": signature,
    });
    assert.throws(() => verifySupplierWebhook("{\"ok\":false}", headers, secret), SignatureError);
  });
});
