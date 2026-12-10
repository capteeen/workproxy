import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SIGNED_IN_HOME, signedInDestination } from "./signed-in-home";

describe("signedInDestination", () => {
  it("sends a missing or open redirect to the proxy home", () => {
    assert.equal(signedInDestination(null), SIGNED_IN_HOME);
    assert.equal(signedInDestination(""), SIGNED_IN_HOME);
    assert.equal(signedInDestination("//evil.example"), SIGNED_IN_HOME);
    assert.equal(signedInDestination("https://evil.example"), SIGNED_IN_HOME);
  });

  it("replaces the old dashboard and the site root", () => {
    assert.equal(signedInDestination("/"), SIGNED_IN_HOME);
    assert.equal(signedInDestination("/dashboard"), SIGNED_IN_HOME);
    assert.equal(signedInDestination("/dashboard/overview"), SIGNED_IN_HOME);
    assert.equal(signedInDestination("/dashboard?new=1"), SIGNED_IN_HOME);
  });

  it("keeps wallet, academy, and other in-app destinations", () => {
    assert.equal(signedInDestination("/dashboard/wallet"), "/dashboard/wallet");
    assert.equal(signedInDestination("/dashboard/wallet/history"), "/dashboard/wallet/history");
    assert.equal(signedInDestination("/academy"), "/academy");
    assert.equal(signedInDestination("/cv"), "/cv");
  });
});
