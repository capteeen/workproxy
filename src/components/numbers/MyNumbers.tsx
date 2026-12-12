"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageSquare, RefreshCw } from "lucide-react";
import { formatPlanPrice } from "@/lib/numbers/retail";
import type { CustomerNumber } from "@/lib/numbers/types";
import styles from "./numbers.module.css";

type SmsItem = {
  id: string;
  from: string;
  to: string;
  body: string;
  receivedAt: string;
};

type InboxState = {
  open: boolean;
  loading: boolean;
  error: string;
  supported: boolean;
  expired: boolean;
  messages: SmsItem[];
  refreshedAt: string | null;
};

function when(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function whenTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function extractOtp(text: string): string | null {
  const match = text.match(/\b(\d{4,8})\b/);
  return match ? match[1] : null;
}

function badge(number: CustomerNumber) {
  if (number.paymentStatus === "UNPAID") return { className: styles.unpaid, label: "Unpaid" };
  if (number.status === "EXPIRED") return { className: styles.expired, label: "Expired" };
  if (number.status === "ACTIVE") return { className: styles.active, label: "Active" };
  return { className: styles.pending, label: "Pending setup" };
}

export default function MyNumbers({ numbers }: { numbers: CustomerNumber[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [inboxes, setInboxes] = useState<Record<string, InboxState>>({});

  async function copyText(key: string, value: string) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => {
        setCopied((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      setCopied(null);
    }
  }

  async function loadMessages(numberId: string) {
    setInboxes((prev) => ({
      ...prev,
      [numberId]: {
        open: true,
        loading: true,
        error: "",
        supported: prev[numberId]?.supported ?? true,
        expired: prev[numberId]?.expired ?? false,
        messages: prev[numberId]?.messages ?? [],
        refreshedAt: prev[numberId]?.refreshedAt ?? null,
      },
    }));

    try {
      const response = await fetch(`/api/numbers/${encodeURIComponent(numberId)}/messages`, {
        method: "GET",
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        error?: string;
        supported?: boolean;
        expired?: boolean;
        messages?: SmsItem[];
        refreshedAt?: string;
      };
      if (!response.ok) {
        setInboxes((prev) => ({
          ...prev,
          [numberId]: {
            ...(prev[numberId] ?? { open: true, supported: true, expired: false, messages: [], refreshedAt: null }),
            open: true,
            loading: false,
            error: payload.error || "Could not load messages right now.",
          },
        }));
        return;
      }
      setInboxes((prev) => ({
        ...prev,
        [numberId]: {
          open: true,
          loading: false,
          error: "",
          supported: payload.supported !== false,
          expired: Boolean(payload.expired),
          messages: Array.isArray(payload.messages) ? payload.messages : [],
          refreshedAt: payload.refreshedAt ?? new Date().toISOString(),
        },
      }));
    } catch {
      setInboxes((prev) => ({
        ...prev,
        [numberId]: {
          ...(prev[numberId] ?? { open: true, supported: true, expired: false, messages: [], refreshedAt: null }),
          open: true,
          loading: false,
          error: "Could not load messages right now.",
        },
      }));
    }
  }

  function toggleInbox(numberId: string) {
    const existing = inboxes[numberId];
    if (existing?.open) {
      setInboxes((prev) => ({
        ...prev,
        [numberId]: { ...existing, open: false },
      }));
      return;
    }
    void loadMessages(numberId);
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
        const canReadSms = number.status === "ACTIVE" && number.paymentStatus === "PAID" && Boolean(number.e164);
        const inbox = inboxes[number.id];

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
            {(number.e164 || canReadSms) && (
              <div className={styles.actionsRow}>
                {number.e164 && (
                  <button type="button" className={styles.copy} onClick={() => copyText(`num:${number.id}`, number.e164!)}>
                    {copied === `num:${number.id}` ? "Copied" : "Copy number"}
                  </button>
                )}
                {canReadSms && (
                  <button
                    type="button"
                    className={`${styles.copy} ${inbox?.open ? styles.copyActive : ""}`}
                    onClick={() => toggleInbox(number.id)}
                  >
                    <MessageSquare size={15} />
                    {inbox?.open ? "Hide SMS inbox" : "View SMS inbox"}
                  </button>
                )}
              </div>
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
            {number.status === "EXPIRED" && (
              <p className={styles.meta}>{until ? `Expired on ${until}.` : "Plan expired."}</p>
            )}
            {canReadSms && inbox?.open && (
              <div className={styles.inbox}>
                <div className={styles.inboxHead}>
                  <strong>Incoming SMS</strong>
                  <button
                    type="button"
                    className={styles.refreshBtn}
                    disabled={inbox.loading}
                    onClick={() => void loadMessages(number.id)}
                  >
                    <RefreshCw size={14} />
                    {inbox.loading ? "Checking..." : "Refresh"}
                  </button>
                </div>
                {inbox.error && <p className={styles.inboxError}>{inbox.error}</p>}
                {!inbox.error && !inbox.supported && (
                  <p className={styles.inboxEmpty}>
                    In-app SMS viewing is not available for this number&apos;s carrier yet.
                  </p>
                )}
                {!inbox.error && inbox.supported && !inbox.loading && inbox.messages.length === 0 && (
                  <p className={styles.inboxEmpty}>
                    No texts received yet. Send an SMS or verification code to {number.e164}, then click Refresh.
                  </p>
                )}
                {inbox.messages.length > 0 && (
                  <ul className={styles.msgList}>
                    {inbox.messages.map((msg) => {
                      const otp = extractOtp(msg.body);
                      return (
                        <li key={msg.id} className={styles.msgItem}>
                          <div className={styles.msgMeta}>
                            <span>From <b>{msg.from}</b></span>
                            <span>{whenTime(msg.receivedAt)}</span>
                          </div>
                          <p className={styles.msgBody}>{msg.body}</p>
                          <div className={styles.msgActions}>
                            {otp && (
                              <button
                                type="button"
                                className={styles.otpBtn}
                                onClick={() => copyText(`otp:${msg.id}`, otp)}
                              >
                                {copied === `otp:${msg.id}` ? "Copied code" : `Copy code ${otp}`}
                              </button>
                            )}
                            <button
                              type="button"
                              className={styles.msgCopyBtn}
                              onClick={() => copyText(`msg:${msg.id}`, msg.body)}
                            >
                              {copied === `msg:${msg.id}` ? "Copied" : "Copy text"}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
