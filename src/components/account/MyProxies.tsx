"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/geo";
import type { ProxyCard } from "@/lib/proxies/types";
import styles from "./account.module.css";

function Copy({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={styles.copy} onClick={() => { navigator.clipboard?.writeText(value); setDone(true); setTimeout(() => setDone(false), 1200); }}>
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export default function MyProxies({ proxies }: { proxies: ProxyCard[] }) {
  const [rows, setRows] = useState(proxies);
  const [message, setMessage] = useState("");

  const act = async (id: string, body: Record<string, unknown>) => {
    setMessage("");
    const response = await fetch(`/api/proxies/instances/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "That change failed.");
      return;
    }
    setRows((current) => current.map((row) => row.id === id ? data.proxy : row));
  };

  const addon = async (id: string, kind: "EXTEND" | "BANDWIDTH", amount: number) => {
    const quote = await fetch(`/api/proxies/instances/${id}/addon`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phase: "quote", kind, periodInMonths: kind === "EXTEND" ? amount : undefined, bandwidthGb: kind === "BANDWIDTH" ? amount : undefined }),
    }).then((response) => response.json());
    if (!quote.sellAmount) {
      setMessage(quote.error ?? "Price unavailable.");
      return;
    }
    if (!window.confirm(`Pay ${formatMoney(quote.sellAmount, quote.currency)} from your wallet?`)) return;
    const response = await fetch(`/api/proxies/instances/${id}/addon`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phase: "wallet",
        kind,
        expectedAmount: quote.sellAmount,
        periodInMonths: kind === "EXTEND" ? amount : undefined,
        bandwidthGb: kind === "BANDWIDTH" ? amount : undefined,
      }),
    });
    const data = await response.json();
    setMessage(response.ok ? "Paid from your wallet." : (data.error ?? "Payment failed."));
    if (response.ok) window.location.reload();
  };

  if (rows.length === 0) {
    return (
      <div id="my-proxies">
        <h1 className={styles.hey}>My proxies</h1>
        <p className={styles.sub}>You do not have any proxies yet.</p>
        <Link href="/proxies" className={styles.orange}>Buy a proxy</Link>
      </div>
    );
  }

  return (
    <div id="my-proxies">
      <h1 className={styles.hey}>My proxies</h1>
      {rows.some((row) => row.sample) && <p className={styles.note}>Sample credentials. These were not bought from the reseller because the API keys are not configured.</p>}
      {message && <p className={styles.note}>{message}</p>}
      {rows.map((proxy) => {
        const host = proxy.connectIp || proxy.publicIp || "Pending";
        return (
          <article key={proxy.id} className={styles.proxyCard}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <b>{proxy.serviceLabel}</b>
              <span className={styles.pill}>{proxy.status}</span>
            </div>
            <div className={styles.meta}>
              {proxy.countryCode && <span>{proxy.countryCode}</span>}
              {proxy.proxyType && <span>{proxy.proxyType}</span>}
              {proxy.expiresAt && <span>Expires {new Date(proxy.expiresAt).toLocaleDateString("en-GB")}</span>}
            </div>
            <p className={styles.secret}>{host} <Copy value={host} /></p>
            <p className={styles.secret}>
              HTTP {proxy.httpPort ?? "—"} · HTTPS {proxy.httpsPort ?? "—"} · SOCKS5 {proxy.socks5Port ?? "—"}
            </p>
            {proxy.username && <p className={styles.secret}>{proxy.username} / {proxy.password} <Copy value={`${proxy.username}:${proxy.password}`} /></p>}
            {proxy.whitelistedIps.length > 0 && <p>Whitelist: {proxy.whitelistedIps.join(", ")}</p>}
            <p>Bandwidth {proxy.bandwidthUsed ?? "0"} / {proxy.bandwidthTotal ?? "—"} GB</p>
            {proxy.maintenanceStartsAt && <p className={styles.note}>Maintenance {new Date(proxy.maintenanceStartsAt).toLocaleString()} – {proxy.maintenanceEndsAt ? new Date(proxy.maintenanceEndsAt).toLocaleString() : "open"}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <button type="button" className={styles.ghost} onClick={() => act(proxy.id, { action: "rotate" })}>Rotate IP</button>
              <button type="button" className={styles.ghost} onClick={() => act(proxy.id, { action: "protocol", newType: proxy.proxyType === "SOCKS5" ? "HTTP" : "SOCKS5" })}>Switch protocol</button>
              <button type="button" className={styles.ghost} onClick={() => act(proxy.id, { action: "auto-extend", enabled: !proxy.autoExtendEnabled })}>{proxy.autoExtendEnabled ? "Disable auto-extend" : "Enable auto-extend"}</button>
              <button type="button" className={styles.ghost} onClick={() => addon(proxy.id, "EXTEND", 1)}>Extend 1 month</button>
              <button type="button" className={styles.ghost} onClick={() => addon(proxy.id, "BANDWIDTH", 1)}>Buy 1 GB</button>
            </div>
            <form style={{ display: "flex", gap: 8, marginTop: 8 }} onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); act(proxy.id, { action: "whitelist", ips: String(data.get("ips") ?? "") }); }}>
              <input name="ips" className={styles.search} placeholder="Whitelist IPs, comma separated" defaultValue={proxy.whitelistedIps.join(", ")} />
              <button className={styles.ghost} type="submit">Save</button>
            </form>
          </article>
        );
      })}
    </div>
  );
}
