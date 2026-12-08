import { NextResponse } from "next/server";
import { jsonError, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { syncOrderProxies } from "@/lib/proxies/fulfilment";
import { toProxyCard } from "@/lib/proxies/records";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const order = await prisma.proxyOrder.findFirst({
      where: { id, userId: user.id },
      include: { proxies: { include: { order: { select: { id: true, serviceId: true, serviceLabel: true, planLabel: true, status: true } } } } },
    });
    if (!order) throw new HttpError(404, "That order was not found.");
    if (order.supplierOrderId && !order.supplierOrderId.startsWith("sample-") && (order.status === "PENDING_PROXIES" || order.status === "PAID" || order.status === "FULFILLING")) {
      await syncOrderProxies(order.id).catch(() => undefined);
    }
    const fresh = await prisma.proxyOrder.findFirst({
      where: { id, userId: user.id },
      include: { proxies: { include: { order: { select: { id: true, serviceId: true, serviceLabel: true, planLabel: true, status: true } } } } },
    });
    if (!fresh) throw new HttpError(404, "That order was not found.");
    return NextResponse.json({
      id: fresh.id,
      status: fresh.status,
      serviceLabel: fresh.serviceLabel,
      sellAmount: fresh.sellAmount,
      sellCurrency: fresh.sellCurrency,
      fulfilmentError: fresh.fulfilmentError,
      testMode: fresh.testMode,
      proxies: fresh.proxies.map(toProxyCard),
    });
  } catch (error) {
    return jsonError(error);
  }
}
