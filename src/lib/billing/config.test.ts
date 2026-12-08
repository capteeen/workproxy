import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { checkoutMode, testPaymentsAllowed } from "./config";

const KEYS = ["NODE_ENV", "VERCEL_ENV", "BACHS_API_KEY", "BACHS_WEBHOOK_SECRET", "PROXYCHEAP_API_KEY", "PROXYCHEAP_API_SECRET"] as const;
const previous = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of KEYS) {
    if (previous[key] === undefined) delete process.env[key];
    else process.env[key] = previous[key];
  }
});

describe("checkout mode", () => {
  it("allows a marked test path only outside production and only without live keys", () => {
    process.env["NODE_ENV"] = "development";
    delete process.env.VERCEL_ENV;
    delete process.env.BACHS_API_KEY;
    delete process.env.BACHS_WEBHOOK_SECRET;
    delete process.env.PROXYCHEAP_API_KEY;
    delete process.env.PROXYCHEAP_API_SECRET;
    assert.equal(testPaymentsAllowed(), true);
    assert.equal(checkoutMode().mode, "test");
  });

  it("never opens the test path in production", () => {
    process.env["NODE_ENV"] = "production";
    process.env.VERCEL_ENV = "production";
    delete process.env.BACHS_API_KEY;
    delete process.env.BACHS_WEBHOOK_SECRET;
    delete process.env.PROXYCHEAP_API_KEY;
    delete process.env.PROXYCHEAP_API_SECRET;
    assert.equal(testPaymentsAllowed(), false);
    assert.equal(checkoutMode().mode, "closed");
  });

  it("does not treat a preview deployment as production", () => {
    process.env["NODE_ENV"] = "production";
    process.env.VERCEL_ENV = "preview";
    delete process.env.BACHS_API_KEY;
    delete process.env.BACHS_WEBHOOK_SECRET;
    delete process.env.PROXYCHEAP_API_KEY;
    delete process.env.PROXYCHEAP_API_SECRET;
    assert.equal(testPaymentsAllowed(), true);
  });
});
