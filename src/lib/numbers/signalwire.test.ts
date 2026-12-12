import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  filterInboundMessages,
  isSignalWirePaperworkError,
  normalizeSignalWireSpaceUrl,
  parseSignalWireAvailable,
  signalwireConfiguredInEnv,
} from "./signalwire-helpers";

describe("SignalWire helpers", () => {
  it("normalizes bare and https SignalWire space URLs and rejects http", () => {
    assert.equal(normalizeSignalWireSpaceUrl("work-proxy.signalwire.com"), "https://work-proxy.signalwire.com");
    assert.equal(normalizeSignalWireSpaceUrl("https://work-proxy.signalwire.com/"), "https://work-proxy.signalwire.com");
    assert.equal(normalizeSignalWireSpaceUrl("http://work-proxy.signalwire.com"), null);
    assert.equal(normalizeSignalWireSpaceUrl(""), null);
    assert.equal(
      signalwireConfiguredInEnv({
        SIGNALWIRE_SPACE_URL: "work-proxy.signalwire.com",
        SIGNALWIRE_PROJECT_ID: "proj_1",
        SIGNALWIRE_API_TOKEN: "tok_1",
      }),
      true,
    );
  });

  it("parses SignalWire LaML available_phone_numbers payloads", () => {
    const rows = parseSignalWireAvailable(
      {
        available_phone_numbers: [
          {
            friendly_name: "(253) 218-6751",
            phone_number: "+12532186751",
            rate_center: "AUBURN",
            region: "WA",
            iso_country: "US",
            address_requirements: "none",
            capabilities: { voice: true, SMS: true, MMS: true },
          },
          {
            phone_number: "+442079460958",
            locality: "London",
            iso_country: "GB",
            address_requirements: "local",
            capabilities: { voice: true, sms: false },
          },
        ],
      },
      "US",
    );
    assert.equal(rows.length, 2);
    assert.equal(rows[0].e164, "+12532186751");
    assert.equal(rows[0].voice, true);
    assert.equal(rows[0].sms, true);
    assert.equal(rows[0].paperwork, "none");
    assert.equal(rows[0].supplierMonthly, "0.50");
    assert.equal(rows[1].country, "GB");
    assert.equal(rows[1].paperwork, "required");
    assert.equal(rows[1].sms, false);
  });

  it("detects address/compliance error responses", () => {
    assert.equal(isSignalWirePaperworkError({ message: "Address SID is required for this country" }), true);
    assert.equal(isSignalWirePaperworkError({ message: "Phone number already taken" }), false);
  });

  it("filters inbound SMS strictly to the owner number and active ownership window", () => {
    const since = new Date("2026-12-12T18:00:00Z");
    const until = new Date("2027-01-12T18:00:00Z");
    const messages = filterInboundMessages(
      {
        messages: [
          {
            sid: "m_valid",
            direction: "inbound",
            from: "+15550001111",
            to: "+15559998888",
            body: "Your verification code is 482910",
            date_sent: "Sat, 12 Dec 2026 18:10:00 +0000",
          },
          {
            sid: "m_outbound",
            direction: "outbound-api",
            from: "+15559998888",
            to: "+15550001111",
            body: "Outbound message",
            date_sent: "Sat, 12 Dec 2026 18:11:00 +0000",
          },
          {
            sid: "m_other_number",
            direction: "inbound",
            from: "+15550001111",
            to: "+15557776666",
            body: "Wrong number",
            date_sent: "Sat, 12 Dec 2026 18:12:00 +0000",
          },
          {
            sid: "m_before_purchase",
            direction: "inbound",
            from: "+15550001111",
            to: "+15559998888",
            body: "Old owner code 111111",
            date_sent: "Fri, 11 Dec 2026 10:00:00 +0000",
          },
        ],
      },
      { e164: "+15559998888", since, until, limit: 20 },
    );

    assert.equal(messages.length, 1);
    assert.equal(messages[0].id, "m_valid");
    assert.equal(messages[0].body, "Your verification code is 482910");
  });
});
