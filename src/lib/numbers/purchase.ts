import "server-only";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import { countryName } from "@/lib/geo";
import { moneyEqual, parseMoney } from "@/lib/money";
import type { AppUser } from "@/lib/access";
import { bachsConfigured } from "@/lib/billing/config";
import { createBachsCheckout } from "@/lib/billing/bachs";
import { creditWallet, debitWallet, getOrCreateWallet } from "@/lib/wallet/service";
import { shopCountries } from "@/lib/numbers/catalog";
import { decidePurchase, type ProvisionState } from "@/lib/numbers/decision";
import { loadStoredPlans } from "@/lib/numbers/plans";
import { resolvePlans, type StoredPlan } from "@/lib/numbers/retail";
import { blockedCountry, normalizeCountry, routeCountry } from "@/lib/numbers/routing";
import { supplierFor } from "@/lib/numbers/suppliers";
import type { ShopCountry, ShopPlan } from "@/lib/numbers/types";
import { toCustomerNumber } from "@/lib/numbers/view";

const NOT_CHARGED = "Your wallet was not charged.";

function addMonths(from: Date, months: number): Date {
  const next = new Date(from.getTime());
  const day = next.getUTCDate();
  next.setUTCMonth(next.getUTCMonth() + months);
  if (next.getUTCDate() < day) next.setUTCDate(0);
  return next;
}

export async function loadShopPlans(): Promise<ShopPlan[]> {
  const stored: StoredPlan[] = await loadStoredPlans();
  return resolvePlans(stored, process.env);
}

export async function loadShopCountries(): Promise<ShopCountry[]> {
  return shopCountries();
}

export async function listMyNumbers(userId: string) {
  const rows = await prisma.virtualNumber.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toCustomerNumber);
}

function parseBody(body: unknown): { country: string; planId: string; expectedAmount: string } {
  if (!body || typeof body !== "object") throw new HttpError(400, "Choose a country and a plan.");
  const record = body as Record<string, unknown>;
  if (typeof record.country !== "string" || typeof record.planId !== "string" || typeof record.expectedAmount !== "string") {
    throw new HttpError(400, "Choose a country and a plan.");
  }
  return { country: record.country, planId: record.planId, expectedAmount: record.expectedAmount };
}

function failureMessage(state: ProvisionState): string {
  if (state === "paperwork") return `This country needs documents before a number can be activated. ${NOT_CHARGED}`;
  if (state === "unavailable") return `No number with calls and texts is available for that country right now. ${NOT_CHARGED}`;
  return `The number could not be provisioned. ${NOT_CHARGED}`;
}

export async function buyVirtualNumber(user: AppUser, body: unknown) {
  const input = parseBody(body);
  const code = normalizeCountry(input.country);
  if (!code || blockedCountry(code)) {
    throw new HttpError(400, "Nigerian numbers are not offered. Choose a foreign country such as the US, UK, or Canada.");
  }
  let supplierId: string;
  try {
    supplierId = routeCountry(code).supplierId;
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : "Choose a country.");
  }
  const plans = await loadShopPlans();
  const plan = plans.find((item) => item.id === input.planId);
  if (!plan) throw new HttpError(400, "That plan is not available.");
  if (!moneyEqual(input.expectedAmount, plan.amount)) {
    throw new HttpError(409, "The price changed. Review it and continue.", { amount: plan.amount, currency: plan.currency });
  }

  const supplier = supplierFor(code);
  const wallet = await getOrCreateWallet(user.id, plan.currency);
  if (wallet.currency !== plan.currency) {
    throw new HttpError(409, `Your wallet is in ${wallet.currency}. This price is in ${plan.currency}.`);
  }

  const reference = `num_${crypto.randomUUID()}`;
  const description = `${countryName(code)} virtual number · ${plan.label}`;

  if (!supplier.configured()) {
    const decision = decidePurchase({ supplierConfigured: false, provision: "not_configured" });
    if (decision.action !== "demo") {
      throw new HttpError(503, `The number could not be started. ${NOT_CHARGED}`);
    }
    const row = await prisma.virtualNumber.create({
      data: {
        userId: user.id,
        country: code,
        planId: plan.id,
        planLabel: plan.label,
        months: plan.months,
        sellAmount: plan.amount,
        sellCurrency: plan.currency,
        supplierId,
        status: decision.status,
        paymentStatus: decision.paymentStatus,
        demo: decision.demo,
        reference,
      },
    });
    return {
      id: row.id,
      status: row.status,
      charged: false,
      message: "Live setup for this country is not finished. Nothing was taken from your wallet, and no phone number was assigned. The request is saved under My numbers as pending.",
    };
  }

  if (parseMoney(wallet.balance) < parseMoney(plan.amount)) {
    throw new HttpError(402, "Your wallet does not have enough for this. Add money and try again.");
  }

  let quote;
  try {
    quote = await supplier.price({ country: code });
  } catch {
    throw new HttpError(503, `The number could not be priced. ${NOT_CHARGED}`);
  }
  if (quote.paperwork === "required") {
    throw new HttpError(409, failureMessage("paperwork"));
  }

  let provision;
  try {
    provision = await supplier.buy({ country: code, reference });
  } catch {
    throw new HttpError(503, failureMessage("failed"));
  }

  const state: ProvisionState = provision.ok ? "active" : provision.reason === "paperwork" || provision.reason === "unavailable" || provision.reason === "not_configured" ? provision.reason : "failed";
  const decision = decidePurchase({ supplierConfigured: true, provision: state });
  if (decision.action !== "activate" || !provision.ok) {
    throw new HttpError(state === "paperwork" ? 409 : 503, provision.ok ? failureMessage("failed") : provision.message);
  }

  const purchased = provision;
  try {
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.virtualNumber.create({
        data: {
          userId: user.id,
          country: code,
          planId: plan.id,
          planLabel: plan.label,
          months: plan.months,
          sellAmount: plan.amount,
          sellCurrency: plan.currency,
          supplierId,
          supplierNumberId: purchased.supplierNumberId,
          supplierMonthly: purchased.supplierMonthly ?? quote.monthlyAmount,
          supplierCurrency: purchased.supplierCurrency ?? quote.currency,
          e164: purchased.e164,
          status: "ACTIVE",
          paymentStatus: "PAID",
          demo: false,
          reference,
          expiresAt: addMonths(new Date(), plan.months),
        },
      });
      await debitWallet(tx, {
        userId: user.id,
        amount: plan.amount,
        currency: plan.currency,
        product: "numbers",
        kind: "PURCHASE",
        description,
        reference,
        externalType: "virtual_number",
        externalId: created.id,
      });
      return created;
    });
    return { id: row.id, status: row.status, charged: true, message: "Your number is ready and was paid from your wallet." };
  } catch (error) {
    console.error("Virtual number provisioned but the wallet debit did not finish", { reference, supplierNumberId: purchased.supplierNumberId });
    if (error instanceof HttpError && (error.status === 402 || error.status === 409)) {
      await prisma.virtualNumber.create({
        data: {
          userId: user.id,
          country: code,
          planId: plan.id,
          planLabel: plan.label,
          months: plan.months,
          sellAmount: plan.amount,
          sellCurrency: plan.currency,
          supplierId,
          supplierNumberId: purchased.supplierNumberId,
          supplierMonthly: purchased.supplierMonthly ?? quote.monthlyAmount,
          supplierCurrency: purchased.supplierCurrency ?? quote.currency,
          e164: purchased.e164,
          status: "ACTIVE",
          paymentStatus: "UNPAID",
          demo: false,
          reference,
          expiresAt: addMonths(new Date(), plan.months),
        },
      });
      throw new HttpError(402, "The number was reserved, but the wallet could not be charged. It is listed under My numbers as unpaid. Fund the wallet and contact support.");
    }
    throw error;
  }
}

export async function startNumberCardCheckout(user: AppUser, request: Request, body: unknown) {
  if (!bachsConfigured()) throw new HttpError(503, "Card payments are not configured.");
  const input = parseBody(body);
  const code = normalizeCountry(input.country);
  if (!code || blockedCountry(code)) {
    throw new HttpError(400, "Nigerian numbers are not offered. Choose a foreign country such as the US, UK, or Canada.");
  }
  let supplierId: string;
  try {
    supplierId = routeCountry(code).supplierId;
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : "Choose a country.");
  }
  const supplier = supplierFor(code);
  if (!supplier.configured()) {
    throw new HttpError(503, "Live setup for this country is not finished, so a card cannot be charged.");
  }
  const plans = await loadShopPlans();
  const plan = plans.find((item) => item.id === input.planId);
  if (!plan) throw new HttpError(400, "That plan is not available.");
  if (!moneyEqual(input.expectedAmount, plan.amount)) {
    throw new HttpError(409, "The price changed. Review it and continue.", { amount: plan.amount, currency: plan.currency });
  }
  const reference = `num_${crypto.randomUUID()}`;
  const row = await prisma.virtualNumber.create({
    data: {
      userId: user.id,
      country: code,
      planId: plan.id,
      planLabel: plan.label,
      months: plan.months,
      sellAmount: plan.amount,
      sellCurrency: plan.currency,
      supplierId,
      status: "AWAITING_PAYMENT",
      paymentStatus: "OPEN",
      demo: false,
      reference,
    },
  });
  try {
    const checkout = await createBachsCheckout(request, {
      amount: plan.amount,
      currency: plan.currency,
      reference,
      email: user.email,
      name: user.name ?? user.email,
      successPath: `/numbers/return/${reference}`,
      cancelPath: `/numbers/cancelled?reference=${reference}`,
      metadata: { reference, kind: "virtual_number", country: code },
    });
    await prisma.virtualNumber.update({ where: { id: row.id }, data: { checkoutId: checkout.checkoutId } });
    return { checkoutUrl: checkout.checkoutUrl, reference, amount: plan.amount, currency: plan.currency };
  } catch (error) {
    await prisma.virtualNumber.update({ where: { id: row.id }, data: { status: "EXPIRED", paymentStatus: "NOT_CHARGED" } });
    throw error;
  }
}

export async function settleNumberPayment(reference: string, paid: { paid: boolean; amount: string; currency: string }, checkoutId: string) {
  const row = await prisma.virtualNumber.findUnique({ where: { reference } });
  if (!row || row.demo) return;
  if (row.e164 && row.paymentStatus === "PAID") return;
  if (!paid.paid) return;
  if (!moneyEqual(row.sellAmount, paid.amount) || row.sellCurrency.toUpperCase() !== paid.currency.toUpperCase()) {
    await prisma.virtualNumber.update({
      where: { id: row.id },
      data: { status: "HELD", paymentStatus: "HELD", checkoutId },
    });
    return;
  }
  if (row.status === "AWAITING_PAYMENT" || row.status === "EXPIRED") {
    const claimed = await prisma.virtualNumber.updateMany({
      where: { id: row.id, status: { in: ["AWAITING_PAYMENT", "EXPIRED"] }, e164: null },
      data: { status: "PROVISIONING", paymentStatus: "PAID", checkoutId },
    });
    if (claimed.count !== 1) return;
  } else if (row.status !== "PROVISIONING") {
    return;
  }
  const current = await prisma.virtualNumber.findUnique({ where: { id: row.id } });
  if (!current || current.e164 || current.status !== "PROVISIONING") return;
  const supplier = supplierFor(current.country);
  let provision;
  try {
    provision = await supplier.buy({ country: current.country, reference });
  } catch {
    provision = { ok: false as const, reason: "supplier_error" as const, message: "The number could not be issued." };
  }
  if (!provision.ok) {
    await creditWallet({
      userId: current.userId,
      amount: current.sellAmount,
      currency: current.sellCurrency,
      product: "numbers",
      kind: "REFUND",
      description: "Refund for a virtual number that could not be issued",
      reference: `refund_${current.id}`,
      externalType: "virtual_number",
      externalId: current.id,
    }).catch(() => undefined);
    await prisma.virtualNumber.update({
      where: { id: current.id },
      data: { status: "FULFILMENT_FAILED", paymentStatus: "PAID" },
    });
    return;
  }
  await prisma.virtualNumber.update({
    where: { id: current.id },
    data: {
      status: "ACTIVE",
      paymentStatus: "PAID",
      e164: provision.e164,
      supplierNumberId: provision.supplierNumberId,
      supplierMonthly: provision.supplierMonthly,
      supplierCurrency: provision.supplierCurrency,
      expiresAt: addMonths(new Date(), current.months),
    },
  });
}

export async function expireNumberCheckout(reference: string) {
  await prisma.virtualNumber.updateMany({
    where: { reference, status: "AWAITING_PAYMENT" },
    data: { status: "EXPIRED" },
  });
}
