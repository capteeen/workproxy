"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPlanPrice } from "@/lib/numbers/retail";
import type { CustomerNumber } from "@/lib/numbers/types";
import styles from "./numbers.module.css";

function when(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function badge(number: CustomerNumber) {
  if (number.paymentStatus === "UNPAID") return { className: styles.unpaid, label: "Unpaid" };
  if (number.status === "ACTIVE") return { className: styles.active, label: "Active" };
  return { className: styles.pending, label: "Pending setup" };
}

export default function MyNumbers({ numbers }: { numbers: CustomerNumber[] }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(number: CustomerNumber) {
    if (!number.e164) return;
    try {
      await navigator.clipboard.writeText(number.e164);
      setCopied(number.id);
    } catch {
      setCopied(null);
    }
  }

  if (numbers.length === 0) {
    return (
      <div className={styles.empty}>
        <h1>My numbers</h1>
        <p>You do not have a virtual number yet. Plans are paid from your Work Proxy wallet.</p>
        <Link href="/numbers" className={styles.inlineCta}>See plans</Link>
      </div>
    );
  }

  return (
    <div className={styles.mine}>
      <div className={styles.mineHead}>
        <div>
          <h1>My numbers</h1>
          <p>Foreign numbers for calls and texts, paid from your wallet.</p>
        </div>
        <Link href="/numbers">Buy a number</Link>
      </div>
      {numbers.map((number) => {
        const state = badge(number);
        const until = when(number.expiresAt);
        return (
          <article key={number.id} className={styles.numberCard}>
            <div className={styles.numberTop}>
              <div>
                <p className={styles.countryLine}><span className={styles.flag}>{number.flag}</span> {number.countryName}</p>
                <p className={styles.e164}>{number.e164 ?? "No number assigned"}</p>
                <p className={styles.meta}>{number.planLabel} · {formatPlanPrice(number.amount, number.currency)}</p>
              </div>
              <span className={`${styles.badge} ${state.className}`}>{state.label}</span>
            </div>
            {number.e164 && (
              <button type="button" className={styles.copy} onClick={() => copy(number)}>
                {copied === number.id ? "Copied" : "Copy number"}
              </button>
            )}
            {number.demo && (
              <p className={styles.banner}>
                Pending setup. This is not a live number. Nothing was taken from your wallet, and no phone number was assigned.
              </p>
            )}
            {number.paymentStatus === "UNPAID" && (
              <p className={styles.bannerWarm}>
                This number was reserved, but the wallet charge did not finish. Fund the wallet and contact support before treating it as paid.
              </p>
            )}
            {number.status === "ACTIVE" && number.paymentStatus === "PAID" && until && (
              <p className={styles.meta}>Paid through {until}.</p>
            )}
          </article>
        );
      })}
    </div>
  );
}
