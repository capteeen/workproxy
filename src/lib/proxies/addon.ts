import "server-only";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import { applyMarkup, formatScaled, multiplyMoney, parseMoney } from "@/lib/money";
import { supplierConfigured } from "@/lib/billing/config";
import { createBachsCheckout } from "@/lib/billing/bachs";
import { bachsConfigured } from "@/lib/billing/config";
import { debitWallet } from "@/lib/wallet/service";
import { getPricingPolicy } from "@/lib/proxies/pricing";
import { refreshProxyRecord } from "@/lib/proxies/fulfilment";
import { bandwidthPrice, buyBandwidth, extendPeriod, extendPrice } from "@/lib/proxies/supplier";
import type { AppUser } from "@/lib/access";

async function owned(userId: string, instanceId: string) {
  const row = await prisma.proxyInstance.findFirst({
    where: { id: instanceId, order: { userId } },
    include: { order: true },
  });
  if (!row) throw new HttpError(404, "That proxy was not found on your account.");
  return row;
}

async function priceAddon(kind: "EXTEND" | "BANDWIDTH", supplierProxyId: string, sample: boolean, periodInMonths?: number, bandwidthGb?: number) {
  const policy = await getPricingPolicy();
  let supplierCost = "0.00";
  const supplierCurrency = "USD";
  if (sample || !supplierConfigured()) {
    supplierCost = kind === "EXTEND"
      ? multiplyMoney("3.39", periodInMonths ?? 1)
      : multiplyMoney("1.50", bandwidthGb ?? 1);
  } else if (kind === "EXTEND") {
    supplierCost = await extendPrice(supplierProxyId, periodInMonths ?? 1);
  } else {
    supplierCost = await bandwidthPrice(supplierProxyId, bandwidthGb ?? 1);
  }
  const priced = applyMarkup({
    supplierCost,
    fxRate: policy.fxRate,
    markupPercent: policy.markupPercent,
    markupFixed: policy.markupFixed,
    applyFx: supplierCurrency !== policy.currency,
  });
  return { ...priced, currency: policy.currency, supplierCost, supplierCurrency, sample: sample || !supplierConfigured() };
}

export async function quoteAddon(user: AppUser, instanceId: string, kind: "EXTEND" | "BANDWIDTH", periodInMonths?: number, bandwidthGb?: number) {
  const row = await owned(user.id, instanceId);
  if (kind === "EXTEND" && (!periodInMonths || periodInMonths < 1 || periodInMonths > 12)) {
    throw new HttpError(400, "Choose 1 to 12 months.");
  }
  if (kind === "BANDWIDTH" && (!bandwidthGb || bandwidthGb < 1 || bandwidthGb > 1000)) {
    throw new HttpError(400, "Choose 1 to 1000 GB.");
  }
  const priced = await priceAddon(kind, row.supplierProxyId, row.sample, periodInMonths, bandwidthGb);
  return { sellAmount: priced.sellAmount, currency: priced.currency, sample: priced.sample };
}

async function applyAddon(instanceId: string, kind: "EXTEND" | "BANDWIDTH", periodInMonths?: number, bandwidthGb?: number) {
  const row = await prisma.proxyInstance.findUnique({ where: { id: instanceId } });
  if (!row) return;
  if (row.sample || !supplierConfigured()) {
    if (kind === "EXTEND" && row.expiresAt) {
      const next = new Date(row.expiresAt);
      next.setMonth(next.getMonth() + (periodInMonths ?? 1));
      await prisma.proxyInstance.update({ where: { id: row.id }, data: { expiresAt: next } });
    }
    if (kind === "BANDWIDTH") {
      const total = Number(row.bandwidthTotal ?? "0") + (bandwidthGb ?? 0);
      await prisma.proxyInstance.update({ where: { id: row.id }, data: { bandwidthTotal: String(total) } });
    }
    return;
  }
  if (kind === "EXTEND") await extendPeriod(row.supplierProxyId, periodInMonths ?? 1);
  else await buyBandwidth(row.supplierProxyId, bandwidthGb ?? 1);
  await refreshProxyRecord(row.id);
}

export async function runPaidAddon(paymentId: string) {
  const payment = await prisma.proxyPayment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.paymentStatus !== "paid" || payment.fulfilledAt || !payment.proxyInstanceId) return;
  if (payment.kind !== "EXTEND" && payment.kind !== "BANDWIDTH") return;
  const claim = await prisma.proxyPayment.updateMany({
    where: { id: payment.id, fulfilledAt: null, fulfilmentStatus: "PENDING" },
    data: { fulfilmentStatus: "IN_PROGRESS" },
  });
  if (claim.count !== 1) return;
  try {
    await applyAddon(payment.proxyInstanceId, payment.kind, payment.periodInMonths ?? undefined, payment.bandwidthGb ?? undefined);
    await prisma.proxyPayment.update({
      where: { id: payment.id },
      data: { fulfilmentStatus: "DONE", fulfilledAt: new Date() },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The change could not be applied.";
    await prisma.proxyPayment.update({
      where: { id: payment.id },
      data: { fulfilmentStatus: "FAILED", fulfilmentError: message.slice(0, 300) },
    });
  }
}

export async function payAddonFromWallet(user: AppUser, instanceId: string, kind: "EXTEND" | "BANDWIDTH", periodInMonths?: number, bandwidthGb?: number, expectedAmount?: string) {
  const row = await owned(user.id, instanceId);
  const priced = await priceAddon(kind, row.supplierProxyId, row.sample, periodInMonths, bandwidthGb);
  if (!expectedAmount || formatScaled(parseMoney(expectedAmount)) !== priced.sellAmount) {
    throw new HttpError(409, "The price changed. Review it and continue.", { amount: priced.sellAmount, currency: priced.currency });
  }
  const reference = `add_${crypto.randomUUID()}`;
  const payment = await prisma.$transaction(async (tx) => {
    await debitWallet(tx, {
      userId: user.id,
      amount: priced.sellAmount,
      currency: priced.currency,
      product: "proxy",
      kind,
      description: kind === "EXTEND" ? "Extend proxy" : "Extra proxy bandwidth",
      reference,
      externalType: "proxy_instance",
      externalId: row.id,
      testMode: row.sample,
    });
    return tx.proxyPayment.create({
      data: {
        proxyInstanceId: row.id,
        orderId: row.orderId,
        userId: user.id,
        kind,
        reference,
        amount: priced.sellAmount,
        currency: priced.currency,
        supplierCost: priced.supplierCost,
        status: "paid",
        paymentStatus: "paid",
        fulfilmentStatus: "PENDING",
        testMode: row.sample,
        periodInMonths: periodInMonths ?? null,
        bandwidthGb: bandwidthGb ?? null,
        paidAt: new Date(),
      },
    });
  });
  await runPaidAddon(payment.id);
  return { amount: priced.sellAmount, currency: priced.currency };
}

export async function payAddonByCard(user: AppUser, request: Request, instanceId: string, kind: "EXTEND" | "BANDWIDTH", periodInMonths?: number, bandwidthGb?: number, expectedAmount?: string) {
  if (!bachsConfigured()) throw new HttpError(503, "Card payments are not configured.");
  const row = await owned(user.id, instanceId);
  if (row.sample) throw new HttpError(400, "Sample proxies are extended from the wallet.");
  const priced = await priceAddon(kind, row.supplierProxyId, false, periodInMonths, bandwidthGb);
  if (!expectedAmount || formatScaled(parseMoney(expectedAmount)) !== priced.sellAmount) {
    throw new HttpError(409, "The price changed. Review it and continue.", { amount: priced.sellAmount, currency: priced.currency });
  }
  const reference = `add_${crypto.randomUUID()}`;
  const payment = await prisma.proxyPayment.create({
    data: {
      proxyInstanceId: row.id,
      orderId: row.orderId,
      userId: user.id,
      kind,
      reference,
      amount: priced.sellAmount,
      currency: priced.currency,
      supplierCost: priced.supplierCost,
      status: "open",
      fulfilmentStatus: "PENDING",
      periodInMonths: periodInMonths ?? null,
      bandwidthGb: bandwidthGb ?? null,
    },
  });
  const checkout = await createBachsCheckout(request, {
    amount: priced.sellAmount,
    currency: priced.currency,
    reference,
    email: user.email,
    name: user.name ?? user.email,
    successPath: `/proxies/return?reference=${reference}`,
    cancelPath: `/proxies/cancelled?reference=${reference}`,
    metadata: { reference, kind: kind === "EXTEND" ? "proxy_extend" : "proxy_bandwidth" },
  });
  await prisma.proxyPayment.update({ where: { id: payment.id }, data: { checkoutId: checkout.checkoutId } });
  return { checkoutUrl: checkout.checkoutUrl, amount: priced.sellAmount, currency: priced.currency };
}
