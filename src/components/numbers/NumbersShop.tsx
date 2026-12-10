"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { formatPlanPrice } from "@/lib/numbers/retail";
import type { ShopCountry, ShopPlan } from "@/lib/numbers/types";
import styles from "./numbers.module.css";

export default function NumbersShop({
  plans,
  countries,
  signedIn,
  balance,
  currency,
  cardPayments,
}: {
  plans: ShopPlan[];
  countries: ShopCountry[];
  signedIn: boolean;
  balance: string | null;
  currency: string;
  cardPayments: boolean;
}) {
  const router = useRouter();
  const picker = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [countryCode, setCountryCode] = useState(countries.find((item) => item.code === "US")?.code ?? countries[0]?.code ?? "");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const country = countries.find((item) => item.code === countryCode) ?? countries[0];

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (!picker.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function buy(plan: ShopPlan, method: "wallet" | "card") {
    setError("");
    if (!country) return;
    if (!signedIn) {
      router.push("/auth/login?next=/numbers");
      return;
    }
    setBusyId(`${plan.id}:${method}`);
    try {
      const response = await fetch("/api/numbers/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country: country.code, planId: plan.id, expectedAmount: plan.amount, method }),
      });
      const payload = await response.json() as { error?: string; checkoutUrl?: string };
      if (!response.ok) {
        setError(payload.error || "The number could not be started.");
        setBusyId(null);
        return;
      }
      if (payload.checkoutUrl) {
        window.location.assign(payload.checkoutUrl);
        return;
      }
      router.push("/numbers/mine");
      router.refresh();
    } catch {
      setError("The number could not be started. Your wallet was not charged.");
      setBusyId(null);
    }
  }

  if (!country) {
    return <p className={styles.sub}>No foreign countries are available.</p>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <div className={styles.picker} ref={picker}>
          <button
            type="button"
            className={styles.pill}
            aria-expanded={open}
            aria-haspopup="listbox"
            onClick={() => setOpen((value) => !value)}
          >
            <span className={styles.flag} aria-hidden>{country.flag}</span>
            <span>{country.name}</span>
            <ChevronDown size={16} />
          </button>
          {open && (
            <div className={styles.menu} role="listbox">
              {countries.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={item.code === country.code}
                  className={`${styles.option} ${item.code === country.code ? styles.optionOn : ""}`}
                  onClick={() => {
                    setCountryCode(item.code);
                    setOpen(false);
                    setError("");
                  }}
                >
                  <span className={styles.flag} aria-hidden>{item.flag}</span>
                  {item.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <h1>Tailored Pricing for Teams of Any Size</h1>
        <p className={styles.sub}>
          Foreign virtual numbers for calls and texts. Pay from your wallet, or pay with a card through Bachs. The wallet itself is funded by Bachs.
        </p>
        <p className={styles.walletLine}>
          {signedIn && balance
            ? <>Wallet balance {formatPlanPrice(balance, currency)}. <Link href="/numbers/mine">My numbers</Link></>
            : <Link href="/numbers/mine">My numbers</Link>}
        </p>
        <p className={country.live ? styles.live : styles.notice}>
          {country.live
            ? "Pay from wallet orders the number immediately. Pay with card opens Bachs, then the number is ordered after payment."
            : "Live setup for this country is not finished. Get Started Today saves a pending request. Your wallet is not charged, and no phone number is assigned."}
        </p>
        {error && <p className={styles.error}>{error}</p>}
      </div>
      <div className={styles.grid}>
        {plans.map((plan) => (
          <article key={plan.id} className={styles.card}>
            <h2>{plan.label}</h2>
            <p className={styles.price}>
              <strong>{formatPlanPrice(plan.amount, plan.currency)}</strong>
              <span>{plan.durationText}</span>
            </p>
            <ul className={styles.features}>
              {plan.features.map((feature) => (
                <li key={feature}>
                  <span className={styles.check}><Check size={12} strokeWidth={3} /></span>
                  {feature}
                </li>
              ))}
            </ul>
            <button type="button" className={styles.cta} disabled={busyId !== null} onClick={() => buy(plan, "wallet")}>
              {busyId === `${plan.id}:wallet` ? "Please wait" : "Pay from wallet"}
            </button>
            {country.live && cardPayments && (
              <button type="button" className={styles.cta} style={{ marginTop: 8 }} disabled={busyId !== null} onClick={() => buy(plan, "card")}>
                {busyId === `${plan.id}:card` ? "Opening checkout" : "Pay with card"}
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
