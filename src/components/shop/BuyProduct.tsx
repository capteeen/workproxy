"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Offer = {
  id: string;
  title: string;
  amount: string;
  currency: string;
  owned: boolean;
  card: boolean;
  balance: string | null;
  walletCurrency: string | null;
};

export default function BuyProduct({
  productId,
  note,
  returnPath,
}: {
  productId: string;
  note?: string;
  returnPath?: string;
}) {
  const router = useRouter();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"wallet" | "card" | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/shop/checkout?productId=${encodeURIComponent(productId)}`)
      .then(async (response) => {
        const payload = await response.json() as Offer & { error?: string };
        if (!response.ok) throw new Error(payload.error || "This product is not for sale.");
        if (!cancelled) setOffer(payload);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "This product is not for sale.");
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  async function buy(method: "wallet" | "card") {
    setError("");
    setBusy(method);
    try {
      const response = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, method, note }),
      });
      const payload = await response.json() as { error?: string; checkoutUrl?: string; alreadyOwned?: boolean };
      if (response.status === 401) {
        const next = returnPath && returnPath.startsWith("/") ? returnPath : window.location.pathname;
        router.push(`/auth/login?next=${encodeURIComponent(next)}`);
        return;
      }
      if (!response.ok) {
        setError(payload.error || "Payment could not be started.");
        setBusy(null);
        return;
      }
      if (payload.checkoutUrl) {
        window.location.assign(payload.checkoutUrl);
        return;
      }
      const next = returnPath && returnPath.startsWith("/") && !returnPath.startsWith("//") ? returnPath : "/shop/purchases";
      router.push(next);
      router.refresh();
    } catch {
      setError("Payment could not be started.");
      setBusy(null);
    }
  }

  const sameCurrency = offer
    ? (offer.walletCurrency ? offer.walletCurrency === offer.currency : offer.currency === "NGN")
    : false;

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {offer?.owned && <p style={{ margin: 0, fontWeight: 700 }}>You already have access.</p>}
      {error && <p style={{ margin: 0, color: "#b91c1c" }}>{error}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button
          type="button"
          disabled={!offer || offer.owned || busy !== null || !sameCurrency}
          onClick={() => buy("wallet")}
          style={{ background: "#2563eb", color: "white", border: 0, borderRadius: 12, padding: "12px 16px", fontWeight: 700, cursor: "pointer" }}
        >
          {busy === "wallet" ? "Please wait" : "Pay from wallet"}
        </button>
        <button
          type="button"
          disabled={!offer || offer.owned || busy !== null || !offer.card}
          onClick={() => buy("card")}
          style={{ background: "transparent", color: "inherit", border: "1px solid currentColor", borderRadius: 12, padding: "12px 16px", fontWeight: 700, cursor: "pointer" }}
        >
          {busy === "card" ? "Opening checkout" : "Pay with card"}
        </button>
      </div>
      {offer && !sameCurrency && (
        <p style={{ margin: 0, fontSize: 13, opacity: 0.8 }}>
          {offer.walletCurrency ? `Your wallet is in ${offer.walletCurrency}. ` : ""}
          This price is in {offer.currency}, so pay with card.
        </p>
      )}
      {offer && !offer.card && <p style={{ margin: 0, fontSize: 13, opacity: 0.8 }}>Card checkout is not configured on this server.</p>}
    </div>
  );
}
