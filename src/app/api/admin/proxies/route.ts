import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { supplierConfigured } from "@/lib/billing/config";
import { fetchBalance } from "@/lib/proxies/supplier";
import { getPricingPolicy } from "@/lib/proxies/pricing";
import { moneyAdd, moneyMul, moneySub } from "@/lib/money";
import { fulfilPaidOrder, syncOrderProxies } from "@/lib/proxies/fulfilment";

export const dynamic = "force-dynamic";

async function admin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new HttpError(403, "Admin only.");
  return user;
}

export async function GET() {
  try {
    await admin();
    const [orders, policy] = await Promise.all([
      prisma.proxyOrder.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { payments: true, proxies: true } }),
      getPricingPolicy(),
    ]);
    let balance: string | null = null;
    let balanceError: string | null = null;
    if (supplierConfigured()) {
      try {
        balance = await fetchBalance();
      } catch {
        balanceError = "The reseller balance could not be loaded.";
      }
    } else {
      balanceError = "Reseller API keys are not configured.";
    }
    const captured = orders.filter((order) => ["PAID", "FULFILLING", "FULFILLED", "PENDING_PROXIES", "FULFILMENT_FAILED"].includes(order.status));
    let sell = "0.00";
    let cost = "0.00";
    for (const order of captured) {
      sell = moneyAdd(sell, order.sellAmount);
      cost = moneyAdd(cost, moneyMul(order.supplierCost, order.fxRate));
    }
    return NextResponse.json({
      policy,
      balance,
      balanceError,
      revenue: sell,
      supplierCost: cost,
      margin: moneySub(sell, cost),
      currency: policy.currency,
      orders: orders.map((order) => ({
        id: order.id,
        email: order.email,
        serviceLabel: order.serviceLabel,
        status: order.status,
        sellAmount: order.sellAmount,
        sellCurrency: order.sellCurrency,
        supplierCost: order.supplierCost,
        supplierCurrency: order.supplierCurrency,
        margin: moneySub(order.sellAmount, moneyMul(order.supplierCost, order.fxRate)),
        fulfilmentError: order.fulfilmentError,
        supplierOrderId: order.supplierOrderId,
        testMode: order.testMode,
        proxyCount: order.proxies.length,
        createdAt: order.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    await admin();
    const body = await request.json() as { orderId?: string; confirmNewPurchase?: boolean };
    if (!body.orderId) throw new HttpError(400, "Missing order.");
    const order = await prisma.proxyOrder.findUnique({ where: { id: body.orderId } });
    if (!order) throw new HttpError(404, "Order not found.");
    if (order.supplierOrderId) {
      await syncOrderProxies(order.id);
      return NextResponse.json({ ok: true, action: "synced" });
    }
    if (!body.confirmNewPurchase) {
      throw new HttpError(409, "Confirm a new reseller purchase before retrying. Check that it was not already bought.");
    }
    await prisma.proxyOrder.update({ where: { id: order.id }, data: { status: "PAID", fulfilmentError: null } });
    await fulfilPaidOrder(order.id);
    return NextResponse.json({ ok: true, action: "retried" });
  } catch (error) {
    return jsonError(error);
  }
}
