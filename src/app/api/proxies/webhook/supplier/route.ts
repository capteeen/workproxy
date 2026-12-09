import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { readEnv } from "@/lib/billing/config";
import { SignatureError, verifySupplierWebhook } from "@/lib/proxies/supplier-webhook";
import { refreshProxyRecord } from "@/lib/proxies/fulfilment";
import { orderStatusFromProxies } from "@/lib/proxies/records";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const secret = readEnv("PROXYCHEAP_WEBHOOK_SECRET");
  if (!secret) return new Response("Webhook is not configured", { status: 500 });
  let event;
  try {
    event = verifySupplierWebhook(rawBody, request.headers, secret);
  } catch (error) {
    if (error instanceof SignatureError) return new Response("Invalid signature", { status: 400 });
    return new Response("Invalid webhook", { status: 400 });
  }
  try {
    await prisma.billingWebhookEvent.create({ data: { id: event.id, source: "supplier", type: event.event } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return new Response(null, { status: 200 });
    }
    throw error;
  }
  const payload = event.payload as { proxyId?: unknown; status?: unknown; trafficInGb?: unknown; maintenanceWindowId?: unknown; startsAt?: unknown; endsAt?: unknown };
  const proxyId = payload.proxyId === undefined ? null : String(payload.proxyId);
  if (!proxyId) return new Response(null, { status: 200 });
  const row = await prisma.proxyInstance.findUnique({ where: { supplierProxyId: proxyId } });
  if (!row) return new Response(null, { status: 200 });
  if (event.event === "proxy.status.changed" && typeof payload.status === "string") {
    await prisma.proxyInstance.update({ where: { id: row.id }, data: { status: payload.status } });
    const siblings = await prisma.proxyInstance.findMany({ where: { orderId: row.orderId }, select: { id: true, status: true } });
    await prisma.proxyOrder.update({
      where: { id: row.orderId },
      data: { status: orderStatusFromProxies(siblings.map((item) => item.id === row.id ? String(payload.status) : item.status)) },
    });
    if (payload.status === "ACTIVE") await refreshProxyRecord(row.id).catch(() => undefined);
  }
  if (event.event === "proxy.bandwidth.added") {
    const extra = Number(payload.trafficInGb ?? 0);
    const total = Number(row.bandwidthTotal ?? 0) + (Number.isFinite(extra) ? extra : 0);
    await prisma.proxyInstance.update({ where: { id: row.id }, data: { bandwidthTotal: String(total) } });
    await refreshProxyRecord(row.id).catch(() => undefined);
  }
  if (event.event === "proxy.maintenance_window.created") {
    await prisma.proxyInstance.update({
      where: { id: row.id },
      data: {
        maintenanceWindowId: typeof payload.maintenanceWindowId === "string" ? payload.maintenanceWindowId : null,
        maintenanceStartsAt: typeof payload.startsAt === "string" ? new Date(payload.startsAt) : null,
        maintenanceEndsAt: typeof payload.endsAt === "string" ? new Date(payload.endsAt) : null,
      },
    });
  }
  if (event.event === "proxy.maintenance_window.cancelled") {
    await prisma.proxyInstance.update({
      where: { id: row.id },
      data: { maintenanceWindowId: null, maintenanceStartsAt: null, maintenanceEndsAt: null },
    });
  }
  return new Response(null, { status: 200 });
}
