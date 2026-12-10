import Link from "next/link";
import { redirect } from "next/navigation";
import SignedInFrame from "@/components/account/SignedInFrame";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";
import { currentUser } from "@/lib/access";
import { formatMoney } from "@/lib/geo";
import { listPurchases } from "@/lib/shop/purchase";

export const dynamic = "force-dynamic";

export default async function PurchasesPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/login?next=/shop/purchases");
  const purchases = await listPurchases(user.id);
  return (
    <SignedInFrame>
      <section style={{ maxWidth: 720 }}>
        <Heading eyebrow={<span className="badge badge-blue">Purchases</span>} title="Your access" />
        {purchases.length === 0 ? (
          <p>Nothing has been granted yet. If you just paid, refresh in a moment.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12 }}>
            {purchases.map((purchase) => (
              <li key={purchase.id}><Card>
                <strong>{purchase.product.title}</strong>
                <p style={{ margin: "6px 0 0", color: "#57534e" }}>{formatMoney(purchase.amount, purchase.currency)} · {purchase.method === "wallet" ? "Wallet" : "Card"}</p>
              </Card></li>
            ))}
          </ul>
        )}
        <p><Link href="/academy">Academy</Link> · <Link href="/dashboard/wallet">Wallet</Link></p>
      </section>
    </SignedInFrame>
  );
}
