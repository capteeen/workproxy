import "server-only";
import { Prisma } from "@prisma/client";
import type { WebhookEvent } from "@bachs/sdk";
import { prisma } from "@/lib/prisma";
import { moneyEqual } from "@/lib/money";
import { readPaidCheckout } from "@/lib/billing/bachs";
import { cleanReference } from "@/lib/billing/paid";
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

async function lookupReference(reference: string): Promise<{ known: boolean; checkoutId: string | null }> {
  if (reference.startsWith("wal_")) {
    const row = await prisma.walletTransaction.findUnique({ where: { reference } });
    return { known: row != null, checkoutId: row?.checkoutId ?? null };
  }
  const row = await prisma.proxyPayment.findUnique({ where: { reference } });
  return { known: row != null, checkoutId: row?.checkoutId ?? null };
}

async function referenceForCheckout(checkoutId: string): Promise<string | null> {
  const wallet = await prisma.walletTransaction.findUnique({ where: { checkoutId } });
  if (wallet) return wallet.reference;
  const payment = await prisma.proxyPayment.findUnique({ where: { checkoutId } });
  return payment?.reference ?? null;
}

async function checkoutIdFor(reference: string | null): Promise<string | null> {
  const cleaned = cleanReference(reference);
  if (!cleaned) return null;
  const found = await lookupReference(cleaned);
  return found.checkoutId;
}

async function expireProxyPayment(reference: string) {
  const payment = await prisma.proxyPayment.findUnique({ where: { reference } });
  if (!payment || payment.status !== "open") return;
  // A transfer sent before expiry can still complete the checkout. Leave the order open.
  await prisma.proxyPayment.update({ where: { id: payment.id }, data: { status: "expired" } });
}

async function settleProxyPayment(reference: string, paid: { paid: boolean; amount: string; currency: string }, checkoutId: string) {
  const payment = await prisma.proxyPayment.findUnique({ where: { reference } });
  if (!payment || payment.paymentStatus === "paid") return;
  if (!paid.paid) return;
  if (!moneyEqual(payment.amount, paid.amount) || payment.currency.toUpperCase() !== paid.currency.toUpperCase()) {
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
      where: { id: payment.orderId, status: { in: ["AWAITING_PAYMENT", "CANCELLED"] } },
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
  const reference = cleanReference(text(data, "reference") ?? text(metadata, "reference"));
  const checkoutId = text(data, "checkout_id");
  try {
    await prisma.billingWebhookEvent.create({ data: { id: event.id, source: "bachs", type: event.type } });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
  }
  if (event.type === "checkout.expired") {
    const ref = reference ?? (checkoutId ? cleanReference(await referenceForCheckout(checkoutId)) : null);
    if (ref?.startsWith("wal_")) await expireDeposit(ref);
    else if (ref) await expireProxyPayment(ref);
    return;
  }
  if (event.type !== "checkout.completed" && event.type !== "collection.succeeded") return;
  let id = checkoutId;
  if (!id && reference) {
    const found = await lookupReference(reference);
    if (found.checkoutId) id = found.checkoutId;
    else if (found.known) throw new RetryError();
  }
  if (!id) return;
  const paid = await readPaidCheckout(id);
  if (paid.pending) throw new RetryError();
  const sessionReference = cleanReference(paid.reference);
  if (sessionReference && reference && sessionReference !== reference) return;
  const ref = sessionReference ?? reference;
  if (!ref) return;
  if (ref.startsWith("wal_")) {
    await applyVerifiedDeposit(ref, paid, id);
    return;
  }
  await settleProxyPayment(ref, paid, id);
}

export async function confirmCheckoutReference(reference: string) {
  const cleaned = cleanReference(reference);
  if (!cleaned) return { state: "missing" as const };
  const checkoutId = await checkoutIdFor(cleaned);
  if (!checkoutId) return { state: "missing" as const };
  const paid = await readPaidCheckout(checkoutId);
  if (paid.pending || !paid.paid) return { state: "pending" as const };
  const ref = paid.reference ?? cleaned;
  if (paid.reference && paid.reference !== cleaned) return { state: "pending" as const };
  if (ref.startsWith("wal_")) {
    const result = await applyVerifiedDeposit(ref, paid, checkoutId);
    return { state: result };
  }
  await settleProxyPayment(ref, paid, checkoutId);
  return { state: "posted" as const };
}

export async function confirmReturnedCheckout(input: { reference?: string | null; checkoutId?: string | null }) {
  let reference = cleanReference(input.reference);
  if (!reference && input.checkoutId) {
    const paid = await readPaidCheckout(input.checkoutId);
    if (paid.pending || !paid.paid) return { state: "pending" as const, reference: null };
    reference = cleanReference(paid.reference);
  }
  if (!reference) return { state: "missing" as const, reference: null };
  const result = await confirmCheckoutReference(reference);
  return { ...result, reference };
}
