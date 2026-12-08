"use client";

import { useState } from "react";
import type { PricingPolicy } from "@/lib/proxies/pricing";

export default function AdminProxyTools({ policy }: { policy: PricingPolicy }) {
  const [form, setForm] = useState(policy);
  const [message, setMessage] = useState("");
  const save = async () => {
    const response = await fetch("/api/admin/proxies/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setMessage(response.ok ? "Saved." : (data.error ?? "Could not save."));
  };
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 8 }}>Markup and currency</h2>
      <p className="text-sm text-muted" style={{ marginBottom: 12 }}>
        Selling price is the reseller quote, converted with the rate when the currencies differ, then plus this percent and fixed amount. Default before a saved row is 30% and 1600 NGN per USD.
      </p>
      <div className="grid-4">
        <label className="form-group">Percent<input className="form-input" value={form.markupPercent} onChange={(event) => setForm({ ...form, markupPercent: event.target.value })} /></label>
        <label className="form-group">Fixed<input className="form-input" value={form.markupFixed} onChange={(event) => setForm({ ...form, markupFixed: event.target.value })} /></label>
        <label className="form-group">FX rate<input className="form-input" value={form.fxRate} onChange={(event) => setForm({ ...form, fxRate: event.target.value })} /></label>
        <label className="form-group">Currency<input className="form-input" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} /></label>
      </div>
      <button className="btn btn-primary" type="button" style={{ marginTop: 12 }} onClick={save}>Save</button>
      {message && <p style={{ marginTop: 8 }}>{message}</p>}
    </div>
  );
}
