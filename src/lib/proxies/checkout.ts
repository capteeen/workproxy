import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import { moneyEqual } from "@/lib/money";
import { bachsConfigured, checkoutMode, testPaymentsAllowed } from "@/lib/billing/config";
import { createBachsCheckout } from "@/lib/billing/bachs";
import { debitWallet, getOrCreateWallet } from "@/lib/wallet/service";
import { fulfilPaidOrder } from "@/lib/proxies/fulfilment";
import { loadCatalogue, quoteDraft, serviceLabel } from "@/lib/proxies/pricing";
import { loadOptions } from "@/lib/proxies/pricing";
import { assertDraft, parseDraft } from "@/lib/proxies/validate";
import { plansFor } from "@/lib/proxies/catalogue";
import type { AppUser } from "@/lib/access";

async function pricedOrder(user: AppUser, body: unknown, expectedAmount: string) {
  const draft = parseDraft(body);
  const catalogue = await loadCatalogue();
  const service = serviceLabel(catalogue.services, draft.serviceId);
  if (!service) throw new HttpError(400, "That proxy type is not available.");
  const options = await loadOptions(draft.serviceId, draft.planId);
  const plans = plansFor(draft.serviceId, service.plans);
  assertDraft(draft, options, plans);
  const quote = await quoteDraft(draft);
  if (!moneyEqual(expectedAmount, quote.sellAmount)) {
    throw new HttpError(409, "The price changed. Review it and continue.", { amount: quote.sellAmount, currency: quote.currency });
  }
  const mode = checkoutMode();
  if (mode.mode === "closed" && !bachsConfigured()) {
    throw new HttpError(503, mode.reason ?? "Checkout is not available.");
  }
  return { draft, service, quote, mode };
}

export async function payProxyFromWallet(user: AppUser, body: unknown, expectedAmount: string) {
  const { draft, service, quote, mode } = await pricedOrder(user, body, expectedAmount);
  if (mode.mode === "closed") throw new HttpError(503, mode.reason ?? "Checkout is not available.");
  if (mode.mode === "bachs" && !quote.sample) {
    // Live reseller orders are allowed once Bachs and the reseller are both configured.
  } else if (mode.mode !== "test" && quote.sample) {
    throw new HttpError(503, "Live ordering is paused because reseller pricing is unavailable.");
  }
  const wallet = await getOrCreateWallet(user.id, quote.currency);
  if (wallet.currency !== quote.currency) {
    throw new HttpError(409, `Your wallet is in ${wallet.currency}. This order is priced in ${quote.currency}.`);
  }
  const reference = `ord_${crypto.randomUUID()}`;
  const testMode = mode.mode === "test";
  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.proxyOrder.create({
      data: {
        userId: user.id,
        email: user.email,
        serviceId: service.id,
        serviceLabel: service.label,
        planId: draft.planId,
        planLabel: service.plans.find((plan) => plan.id === draft.planId)?.label,
        config: draft as Prisma.InputJsonValue,
        supplierCost: quote.supplierCost,
        supplierCurrency: quote.supplierCurrency,
        fxRate: quote.fxRate,
        markupPercent: quote.markupPercent,
        markupFixed: quote.markupFixed,
        sellAmount: quote.sellAmount,
        sellCurrency: quote.currency,
        priceSource: quote.sample ? "sample" : "live",
        paidVia: "wallet",
        status: "PAID",
        testMode,
      },
    });
    await debitWallet(tx, {
      userId: user.id,
      amount: quote.sellAmount,
      currency: quote.currency,
      product: "proxy",
      kind: "PURCHASE",
      description: service.label,
      reference,
      externalType: "proxy_order",
      externalId: created.id,
      testMode,
    });
    await tx.proxyPayment.create({
      data: {
        orderId: created.id,
        userId: user.id,
        kind: "PURCHASE",
        reference,
        amount: quote.sellAmount,
        currency: quote.currency,
        supplierCost: quote.supplierCost,
        status: "paid",
        paymentStatus: "paid",
        fulfilmentStatus: "PENDING",
        testMode,
        paidAt: new Date(),
      },
    });
    return created;
  });
  await fulfilPaidOrder(order.id);
  return { orderId: order.id, amount: quote.sellAmount, currency: quote.currency };
}

export async function payProxyByCard(user: AppUser, request: Request, body: unknown, expectedAmount: string) {
  if (!bachsConfigured()) throw new HttpError(503, "Card payments are not configured.");
  const { draft, service, quote } = await pricedOrder(user, body, expectedAmount);
  if (quote.sample) throw new HttpError(503, "Card checkout needs a live reseller price.");
  const reference = `ord_${crypto.randomUUID()}`;
  const order = await prisma.proxyOrder.create({
    data: {
      userId: user.id,
      email: user.email,
      serviceId: service.id,
      serviceLabel: service.label,
      planId: draft.planId,
      planLabel: service.plans.find((plan) => plan.id === draft.planId)?.label,
      config: draft as Prisma.InputJsonValue,
      supplierCost: quote.supplierCost,
      supplierCurrency: quote.supplierCurrency,
      fxRate: quote.fxRate,
      markupPercent: quote.markupPercent,
      markupFixed: quote.markupFixed,
      sellAmount: quote.sellAmount,
      sellCurrency: quote.currency,
      priceSource: "live",
      paidVia: "card",
      status: "AWAITING_PAYMENT",
      testMode: false,
    },
  });
  const payment = await prisma.proxyPayment.create({
    data: {
      orderId: order.id,
      userId: user.id,
      kind: "PURCHASE",
      reference,
      amount: quote.sellAmount,
      currency: quote.currency,
      supplierCost: quote.supplierCost,
      status: "open",
      testMode: false,
    },
  });
  try {
    const checkout = await createBachsCheckout(request, {
      amount: quote.sellAmount,
      currency: quote.currency,
      reference,
      email: user.email,
      name: user.name ?? user.email,
      successPath: `/proxies/return?reference=${reference}`,
      cancelPath: `/proxies/cancelled?reference=${reference}`,
      metadata: { reference, kind: "proxy_order" },
    });
    await prisma.proxyPayment.update({ where: { id: payment.id }, data: { checkoutId: checkout.checkoutId } });
    return { orderId: order.id, checkoutUrl: checkout.checkoutUrl, amount: quote.sellAmount, currency: quote.currency };
  } catch (error) {
    await prisma.proxyOrder.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    throw error;
  }
}

export function assertTestPayments() {
  if (!testPaymentsAllowed()) throw new HttpError(403, "Test checkout is not available.");
}
