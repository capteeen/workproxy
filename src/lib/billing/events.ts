import "server-only";
import { Prisma } from "@prisma/client";
import type { WebhookEvent } from "@bachs/sdk";
import { prisma } from "@/lib/prisma";
import { moneyEqual } from "@/lib/money";
import { readPaidCheckout } from "@/lib/billing/bachs";
import { applyVerifiedDeposit, expireDeposit } from "@/lib/wallet/service";
import { fulfilPaidOrder } from "@/lib/proxies/fulfilment";
import { runPaidAddon } from "@/lib/proxies/addon";

export class RetryError extends Error {
  constructor() {
    super("Payment status is not available yet.");
    this.name = "RetryError";
  }
}

function text(data: Record<string, unknown> | null, key: string): string | null {
  const value = data?.[key];
  return typeof value === "string" ? value : null;
}

async function checkoutIdFor(reference: string | null): Promise<string | null> {
  if (!reference) return null;
  if (reference.startsWith("wal_")) {
    const row = await prisma.walletTransaction.findUnique({ where: { reference } });
    return row?.checkoutId ?? null;
  }
  const row = await prisma.proxyPayment.findUnique({ where: { reference } });
  return row?.checkoutId ?? null;
}

async function expireProxyPayment(reference: string) {
  const payment = await prisma.proxyPayment.findUnique({ where: { reference } });
  if (!payment || payment.status !== "open") return;
  await prisma.proxyPayment.update({ where: { id: payment.id }, data: { status: "expired" } });
  if (payment.orderId) {
    await prisma.proxyOrder.updateMany({
      where: { id: payment.orderId, status: "AWAITING_PAYMENT" },
      data: { status: "CANCELLED" },
    });
  }
}

async function settleProxyPayment(reference: string, paid: { paid: boolean; amount: string; currency: string }, checkoutId: string) {
  const payment = await prisma.proxyPayment.findUnique({ where: { reference } });
  if (!payment || payment.paymentStatus === "paid") return;
  if (!paid.paid) return;
  if (!moneyEqual(payment.amount, paid.amount) || payment.currency !== paid.currency) {
    await prisma.proxyPayment.update({
      where: { id: payment.id },
      data: { fulfilmentStatus: "HELD", heldReason: `Payment ${paid.amount} ${paid.currency} does not match ${payment.amount} ${payment.currency}.` },
    });
    return;
  }
  const claimed = await prisma.proxyPayment.updateMany({
    where: { id: payment.id, paymentStatus: null },
    data: { paymentStatus: "paid", status: "paid", paidAt: new Date(), checkoutId },
  });
  if (claimed.count !== 1) return;
  if (payment.orderId && payment.kind === "PURCHASE") {
    await prisma.proxyOrder.updateMany({
      where: { id: payment.orderId, status: "AWAITING_PAYMENT" },
      data: { status: "PAID" },
    });
    await fulfilPaidOrder(payment.orderId);
    return;
  }
  await runPaidAddon(payment.id);
}

export async function handleBachsEvent(event: WebhookEvent) {
  const data = event.data ?? {};
  const metadata = data.metadata && typeof data.metadata === "object" ? data.metadata as Record<string, unknown> : null;
  const reference = text(data, "reference") ?? text(metadata, "reference");
  const checkoutId = text(data, "checkout_id");
  try {
    await prisma.billingWebhookEvent.create({ data: { id: event.id, source: "bachs", type: event.type } });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
  }
  if (event.type === "checkout.expired") {
    if (reference?.startsWith("wal_")) await expireDeposit(reference);
    else if (reference) await expireProxyPayment(reference);
    return;
  }
  if (event.type !== "checkout.completed" && event.type !== "collection.succeeded") return;
  const id = checkoutId ?? await checkoutIdFor(reference);
  if (!id) throw new RetryError();
  const paid = await readPaidCheckout(id);
  if (paid.pending) throw new RetryError();
  const ref = paid.reference ?? reference;
  if (!ref) return;
  if (ref.startsWith("wal_")) {
    await applyVerifiedDeposit(ref, paid, id);
    return;
  }
  await settleProxyPayment(ref, paid, id);
}

export async function confirmCheckoutReference(reference: string) {
  const checkoutId = await checkoutIdFor(reference);
  if (!checkoutId) return { state: "missing" as const };
  const paid = await readPaidCheckout(checkoutId);
  if (paid.pending || !paid.paid) return { state: "pending" as const };
  const ref = paid.reference ?? reference;
  if (ref.startsWith("wal_")) {
    const result = await applyVerifiedDeposit(ref, paid, checkoutId);
    return { state: result };
  }
  await settleProxyPayment(ref, paid, checkoutId);
  return { state: "posted" as const };
}
