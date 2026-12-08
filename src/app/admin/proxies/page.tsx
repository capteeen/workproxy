import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import { supplierConfigured } from "@/lib/billing/config";
import { fetchBalance } from "@/lib/proxies/supplier";
import { getPricingPolicy } from "@/lib/proxies/pricing";
import { moneyAdd, moneyMul, moneySub } from "@/lib/money";
import { formatMoney } from "@/lib/geo";
import AdminProxyTools from "@/components/account/AdminProxyTools";

export const dynamic = "force-dynamic";

export default async function AdminProxiesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user as { role?: string }).role !== "admin") redirect("/dashboard");
  const [orders, policy] = await Promise.all([
    prisma.proxyOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { proxies: true } }),
    getPricingPolicy(),
  ]);
  let balance: string | null = null;
  let balanceError: string | null = supplierConfigured() ? null : "Reseller API keys are not configured.";
  if (supplierConfigured()) {
    try {
      balance = await fetchBalance();
    } catch {
      balanceError = "The reseller balance could not be loaded.";
    }
  }
  const captured = orders.filter((order) => ["PAID", "FULFILLING", "FULFILLED", "PENDING_PROXIES", "FULFILMENT_FAILED"].includes(order.status));
  let sell = "0.00";
  let cost = "0.00";
  for (const order of captured) {
    sell = moneyAdd(sell, order.sellAmount);
    cost = moneyAdd(cost, moneyMul(order.supplierCost, order.fxRate));
  }
  return (
    <>
      <Navbar />
      <main className="container section">
        <p className="text-sm text-muted"><Link href="/admin">Admin</Link> / Proxy orders</p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 36, margin: "8px 0 18px" }}>Proxy orders</h1>
        <div className="grid-3" style={{ marginBottom: 20 }}>
          <div className="card"><p className="text-sm text-muted">Reseller balance</p><b>{balanceError ?? balance ?? "—"}</b></div>
          <div className="card"><p className="text-sm text-muted">Customer revenue</p><b>{formatMoney(sell, policy.currency)}</b></div>
          <div className="card"><p className="text-sm text-muted">Margin</p><b>{formatMoney(moneySub(sell, cost), policy.currency)}</b></div>
        </div>
        <AdminProxyTools policy={policy} />
        <div className="card" style={{ overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>When</th><th>Customer</th><th>Proxy</th><th>Status</th><th>Sell</th><th>Cost</th><th>Margin</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.createdAt.toLocaleDateString("en-GB")}</td>
                  <td>{order.email}</td>
                  <td>{order.serviceLabel}{order.testMode ? " · test" : ""}</td>
                  <td>{order.status}{order.fulfilmentError ? ` — ${order.fulfilmentError}` : ""}</td>
                  <td>{formatMoney(order.sellAmount, order.sellCurrency)}</td>
                  <td>{order.supplierCost} {order.supplierCurrency}</td>
                  <td>{formatMoney(moneySub(order.sellAmount, moneyMul(order.supplierCost, order.fxRate)), order.sellCurrency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
