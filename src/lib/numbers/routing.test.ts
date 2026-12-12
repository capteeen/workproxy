import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { offeredCountryCodes, routeCountry } from "./routing";

describe("number supplier routing", () => {
  const env = {} as Record<string, string | undefined>;

  it("sends the UK to DIDHub and the US and Canada to Zernio", () => {
    assert.equal(routeCountry("GB", env).supplierId, "didhub");
    assert.equal(routeCountry("UK", env).supplierId, "didhub");
    assert.equal(routeCountry("us", env).supplierId, "zernio");
    assert.equal(routeCountry("CA", env).supplierId, "zernio");
  });

  it("sends other foreign countries to the default supplier", () => {
    assert.equal(routeCountry("DE", env).supplierId, "zernio");
    assert.equal(routeCountry("AU", { NUMBERS_SUPPLIER_DEFAULT: "didhub" }).supplierId, "didhub");
  });

  it("lets one country move without changing the others", () => {
    const custom = { NUMBERS_SUPPLIER_GB: "zernio", NUMBERS_SUPPLIER_DE: "didhub" };
    assert.equal(routeCountry("GB", custom).supplierId, "zernio");
    assert.equal(routeCountry("US", custom).supplierId, "zernio");
    assert.equal(routeCountry("DE", custom).supplierId, "didhub");
  });

  it("reads a JSON map after the per-country variable", () => {
    const custom = { NUMBERS_SUPPLIER_MAP: '{"AU":"didhub","US":"didhub"}', NUMBERS_SUPPLIER_US: "zernio" };
    assert.equal(routeCountry("AU", custom).supplierId, "didhub");
    assert.equal(routeCountry("US", custom).supplierId, "zernio");
  });

  it("routes all countries to SignalWire when SignalWire credentials are configured", () => {
    const swEnv = {
      SIGNALWIRE_SPACE_URL: "work-proxy.signalwire.com",
      SIGNALWIRE_PROJECT_ID: "proj-123",
      SIGNALWIRE_API_TOKEN: "PSK_abc",
    };
    assert.equal(routeCountry("US", swEnv).supplierId, "signalwire");
    assert.equal(routeCountry("CA", swEnv).supplierId, "signalwire");
    assert.equal(routeCountry("GB", swEnv).supplierId, "signalwire");
    assert.equal(routeCountry("AU", swEnv).supplierId, "signalwire");
  });

  it("refuses Nigerian numbers and drops them from the picker", () => {
    assert.throws(() => routeCountry("NG", env), /Nigerian numbers are not offered/);
    assert.throws(() => routeCountry("NG", { NUMBERS_SUPPLIER_NG: "zernio" }), /Nigerian numbers are not offered/);
    const offered = offeredCountryCodes({ NUMBERS_COUNTRIES: "US, NG, GB, uk" });
    assert.deepEqual(offered, ["US", "GB"]);
  });
});
