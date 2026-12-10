import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bachsClientOptions } from "./client";

describe("Bachs client host", () => {
  it("lets the key prefix choose live or sandbox and does not set a base URL", () => {
    const live = bachsClientOptions("sk_live_example");
    const sandbox = bachsClientOptions("sk_sandbox_example");
    assert.equal(live.logLevel, "warn");
    assert.equal("baseURL" in live, false);
    assert.equal("baseURL" in sandbox, false);
    assert.equal(live.apiKey.startsWith("sk_live_"), true);
    assert.equal(sandbox.apiKey.startsWith("sk_sandbox_"), true);
  });

  it("rejects a key the SDK cannot route", () => {
    assert.throws(() => bachsClientOptions("pk_live_example"), /sk_live_|sk_sandbox_/);
  });
});
