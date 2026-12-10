import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  const { id } = await params;
  const order = await prisma.proxyOrder.findFirst({ where: { id, userId: user.id } });
  if (!order) notFound();
  const copy: Record<string, string> = {
    AWAITING_PAYMENT: "Waiting for payment confirmation.",
    PAID: "Payment confirmed. The proxy is being issued.",
    FULFILLING: "The order is being placed with the reseller.",
    PENDING_PROXIES: "Paid. The proxy is still being issued and will show up in My proxies.",
    FULFILLED: "Your proxy is ready.",
    FULFILMENT_FAILED: order.fulfilmentError ?? "Payment was received but the proxy could not be issued. It is with support. You do not need to pay again.",
    CANCELLED: "This order was cancelled.",
  };
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f6f4f1", padding: 24 }}>
      <section style={{ background: "white", borderRadius: 24, padding: 32, maxWidth: 520 }}>
        <p style={{ color: "#2563eb", fontWeight: 800, letterSpacing: "0.08em", fontSize: 12 }}>ORDER</p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 36 }}>{order.serviceLabel}</h1>
        <p style={{ margin: "8px 0" }}>{formatMoney(order.sellAmount, order.sellCurrency)}</p>
        <p style={{ color: "#57534e" }}>{copy[order.status] ?? order.status}</p>
        {order.testMode && <p style={{ color: "#1e40af" }}>Test order. No live reseller purchase was made.</p>}
        <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
          <Link href="/proxies/mine">My proxies</Link>
          <Link href="/proxies">Buy another</Link>
        </div>
      </section>
    </main>
  );
}
