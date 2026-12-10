import "server-only";
import { prisma } from "@/lib/prisma";
import { publicError } from "@/lib/http";
import { supplierConfigured, testPaymentsAllowed } from "@/lib/billing/config";
import { creditWallet } from "@/lib/wallet/service";
import { orderStatusFromProxies, proxyWrite, type SupplierProxy } from "@/lib/proxies/records";
import { executeOrder, fetchOrderProxies, fetchProxy, SupplierError } from "@/lib/proxies/supplier";
import { supplierOrderBody } from "@/lib/proxies/validate";
import type { OrderDraft } from "@/lib/proxies/types";

async function rememberProxies(orderId: string, rows: unknown[], sample: boolean) {
  for (const row of rows) {
    const data = proxyWrite(orderId, row as SupplierProxy, sample);
    if (!data) continue;
    const { supplierProxyId, ...update } = data;
    await prisma.proxyInstance.upsert({
      where: { supplierProxyId },
      create: data,
      update,
    });
  }
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

async function storeSampleProxies(order: { id: string; serviceId: string; config: unknown; sellCurrency: string }) {
  const draft = order.config as OrderDraft;
  const ordered = draft.packageId ? Number(draft.packageId) : draft.quantity ?? 1;
  const count = Math.max(1, Math.min(Number.isFinite(ordered) ? ordered : 1, 3));
  const ipv6 = order.serviceId.includes("ipv6");
  const rows: SupplierProxy[] = Array.from({ length: count }, (_, index) => ({
    id: `sample-${order.id}-${index + 1}`,
    status: "ACTIVE",
    networkType: order.serviceId.includes("mobile") ? "MOBILE" : order.serviceId.includes("residential") ? "RESIDENTIAL_STATIC" : "DATACENTER",
    countryCode: draft.country,
    proxyType: "HTTP",
    authentication: { username: "sample_user", password: `sample-${order.id.slice(0, 8)}`, whitelistedIps: [] },
    connection: {
      publicIp: ipv6 ? `2001:db8::${index + 10}` : `203.0.113.${10 + index}`,
      connectIp: ipv6 ? `2001:db8::${index + 10}` : `203.0.113.${10 + index}`,
      ipVersion: ipv6 ? "IPv6" : "IPv4",
      httpPort: 8080,
      httpsPort: 8443,
      socks5Port: 1080,
    },
    createdAt: new Date().toISOString(),
    expiresAt: addMonths(new Date(), draft.periodMonths ?? 1).toISOString(),
    bandwidth: draft.traffic ? { total: draft.traffic, used: 0 } : undefined,
    autoExtendEnabled: false,
  }));
  await rememberProxies(order.id, rows, true);
  await prisma.proxyOrder.update({
    where: { id: order.id },
    data: {
      status: "FULFILLED",
      supplierOrderId: `sample-${order.id}`,
      fulfilmentError: ordered > count ? `Sample delivery shows ${count} of ${ordered} proxies.` : null,
    },
  });
}

export async function syncOrderProxies(orderId: string) {
  const order = await prisma.proxyOrder.findUnique({ where: { id: orderId } });
  if (!order?.supplierOrderId) return;
  if (order.supplierOrderId.startsWith("sample-") || !supplierConfigured()) return;
  const rows = await fetchOrderProxies(order.supplierOrderId);
  await rememberProxies(order.id, rows, false);
  const statuses = rows.map((row) => (row as SupplierProxy).status).filter((status): status is string => typeof status === "string");
  await prisma.proxyOrder.update({
    where: { id: order.id },
    data: { status: orderStatusFromProxies(statuses), fulfilmentError: null },
  });
}

export async function fulfilPaidOrder(orderId: string) {
  const claim = await prisma.proxyOrder.updateMany({
    where: { id: orderId, status: "PAID", supplierOrderId: null },
    data: { status: "FULFILLING", fulfilmentError: null },
  });
  if (claim.count === 0) {
    await syncOrderProxies(orderId).catch(() => undefined);
    return;
  }
  const order = await prisma.proxyOrder.findUnique({ where: { id: orderId } });
  if (!order) return;
  try {
    if (!supplierConfigured()) {
      if (order.testMode && testPaymentsAllowed()) {
        await storeSampleProxies(order);
        return;
      }
      throw new Error("The reseller connection is not configured, so this order was not placed.");
    }
    if (order.testMode) throw new Error("A test payment cannot place a live reseller order.");
    const draft = order.config as OrderDraft;
    const placed = await executeOrder(order.serviceId, supplierOrderBody(draft, true));
    await prisma.proxyOrder.update({
      where: { id: order.id },
      data: { supplierOrderId: placed.id, supplierPayload: placed.raw as object },
    });
    await syncOrderProxies(order.id);
  } catch (error) {
    const uncertain = error instanceof SupplierError && (error.status === 0 || error.status >= 500);
    await prisma.proxyOrder.update({
      where: { id: order.id },
      data: {
        status: uncertain ? "FULFILLING" : "FULFILMENT_FAILED",
        fulfilmentError: uncertain
          ? "The reseller did not confirm the order. It was left for review so it is not bought twice."
          : publicError(error),
      },
    });
    if (!uncertain && order.paidVia === "wallet") {
      await creditWallet({
        userId: order.userId,
        amount: order.sellAmount,
        currency: order.sellCurrency,
        product: "proxy",
        kind: "REFUND",
        description: "Refund for a proxy order that could not be issued",
        reference: `refund_${order.id}`,
        externalType: "proxy_order",
        externalId: order.id,
        testMode: order.testMode,
      }).catch(() => undefined);
    }
  }
}

export async function refreshProxyRecord(instanceId: string) {
  const row = await prisma.proxyInstance.findUnique({ where: { id: instanceId } });
  if (!row || row.sample || !supplierConfigured()) return row;
  const fresh = await fetchProxy(row.supplierProxyId);
  const data = proxyWrite(row.orderId, fresh as SupplierProxy, false);
  if (!data) return row;
  const { supplierProxyId, ...update } = data;
  return prisma.proxyInstance.update({ where: { supplierProxyId }, data: update });
}

export async function syncPendingOrders(userId?: string) {
  if (!supplierConfigured()) return;
  const orders = await prisma.proxyOrder.findMany({
    where: {
      ...(userId ? { userId } : {}),
      status: { in: ["PENDING_PROXIES", "PAID", "FULFILLING"] },
      supplierOrderId: { not: null },
    },
    take: 20,
  });
  for (const order of orders) {
    if (order.supplierOrderId?.startsWith("sample-")) continue;
    await syncOrderProxies(order.id).catch(() => undefined);
  }
}
