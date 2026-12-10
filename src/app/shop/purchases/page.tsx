import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/access";
import { formatMoney } from "@/lib/geo";
import { listPurchases } from "@/lib/shop/purchase";

export const dynamic = "force-dynamic";

export default async function PurchasesPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/login?next=/shop/purchases");
  const purchases = await listPurchases(user.id);
  return (
    <main style={{ minHeight: "100vh", background: "#f6f4f1", padding: 24 }}>
      <section style={{ maxWidth: 720, margin: "0 auto" }}>
        <p style={{ color: "#2563eb", fontWeight: 800, letterSpacing: "0.08em", fontSize: 12 }}>PURCHASES</p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 40 }}>Your access</h1>
        {purchases.length === 0 ? (
          <p>Nothing has been granted yet. If you just paid, refresh in a moment.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
            {purchases.map((purchase) => (
              <li key={purchase.id} style={{ background: "white", borderRadius: 16, padding: 16 }}>
                <strong>{purchase.product.title}</strong>
                <p style={{ margin: "6px 0 0", color: "#57534e" }}>{formatMoney(purchase.amount, purchase.currency)} · {purchase.method === "wallet" ? "Wallet" : "Card"}</p>
              </li>
            ))}
          </ul>
        )}
        <p><Link href="/academy">Academy</Link> · <Link href="/dashboard/wallet">Wallet</Link></p>
      </section>
    </main>
  );
}
