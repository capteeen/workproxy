"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/geo";
import styles from "./account.module.css";

const REASONS = [
  "My transfer failed or was reversed",
  "My bank wouldn't send to that account",
  "My card didn't work",
  "The fee put me off",
  "Something else",
];

export default function FundWallet({
  currency,
  testMode,
  closedReason,
}: {
  currency: string;
  testMode: boolean;
  closedReason: string | null;
}) {
  const router = useRouter();
  const presets = currency === "NGN" ? [500, 1000, 2000, 5000, 10000, 20000] : [5, 10, 20, 50, 100, 200];
  const [amount, setAmount] = useState(String(presets[2]));
  const [help, setHelp] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const selected = Number(amount);
  const support = useMemo(() => (reason: string) => {
    const text = `Hello Work Proxy, my wallet top-up needs help. ${reason}`;
    return `https://wa.me/2347076245153?text=${encodeURIComponent(text)}`;
  }, []);

  const submit = async () => {
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/wallet/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
      });
      const data = await response.json() as { error?: string; checkoutUrl?: string; mode?: string };
      if (!response.ok) {
        setError(data.error ?? "The top-up could not be started.");
        setPending(false);
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      router.push("/dashboard/wallet/history");
      router.refresh();
    } catch {
      setError("The top-up could not be started.");
      setPending(false);
    }
  };

  return (
    <div className={styles.fundWrap} id="fund-wallet">
      <section className={styles.fundCard}>
        <div className={styles.eyebrow}>WALLET</div>
        <h1>Top up your<br />wallet</h1>
        <p className={styles.sub}>Funds are added instantly after payment.</p>
        {testMode && <p className={styles.note}>Test mode. Continuing will add the amount without charging a card, and it will not place a live reseller order.</p>}
        {closedReason && <p className={styles.note}>{closedReason}</p>}
        {help && (
          <div className={styles.helpBox}>
            <header>
              <h2>Your top-up didn&apos;t come through. What happened?</h2>
              <button type="button" aria-label="Dismiss" onClick={() => setHelp(false)}>×</button>
            </header>
            <p>One tap. It opens a WhatsApp message to support. Nothing is filed as a ticket.</p>
            {REASONS.map((reason) => (
              <a key={reason} className={styles.reason} href={support(reason)} target="_blank" rel="noreferrer">{reason}</a>
            ))}
            <button type="button" className={styles.reason} onClick={() => setHelp(false)}>I&apos;ll pay later</button>
          </div>
        )}
        <label htmlFor="wallet-amount" style={{ fontWeight: 700 }}>Amount</label>
        <input id="wallet-amount" className={styles.field} inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <div className={styles.quick}>Quick select</div>
        <div className={styles.presets}>
          {presets.map((preset) => (
            <button key={preset} type="button" className={`${styles.preset} ${selected === preset ? styles.presetOn : ""}`} onClick={() => setAmount(String(preset))}>
              {formatMoney(String(preset), currency)}
            </button>
          ))}
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <button className={styles.pay} type="button" disabled={pending || Boolean(closedReason)} onClick={submit}>
          {pending ? "Starting payment…" : "Continue to payment"}
        </button>
      </section>
    </div>
  );
}
