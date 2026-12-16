import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import { moneyEqual } from "@/lib/money";
import type { AppUser } from "@/lib/access";
import { bachsConfigured } from "@/lib/billing/config";
import { createBachsCheckout } from "@/lib/billing/bachs";
import { debitWallet } from "@/lib/wallet/service";
import { hasAccess } from "@/lib/shop/access";
import { decideProductPayment } from "@/lib/shop/decision";
import { CV_PRICE_AMOUNT, CV_PRICE_CURRENCY, CV_PRODUCT_ID } from "@/lib/cv/payment";

const NOTE_LIMIT = 240;

const DEFAULT_CATALOG_SEED: Record<string, { kind: string; title: string; summary: string; amount: string; currency: string; syncAmount?: boolean }> = {
  "dispatch-bible": {
    kind: "course",
    title: "The Dispatch Bible",
    summary: "12-chapter independent freight dispatching manual, chapter quizzes, and 60-minute certification exam. Chapter 1 is free to preview.",
    amount: "20000.00",
    currency: "NGN",
  },
  [CV_PRODUCT_ID]: {
    kind: "cv",
    title: "CV tailoring",
    summary: "Tailored Word & PDF CVs — pay ₦5,000 now and get 3 free bonus CV credits (4 generations total).",
    amount: CV_PRICE_AMOUNT,
    currency: CV_PRICE_CURRENCY,
    syncAmount: true,
  },
};

export async function loadProduct(productId: string) {
  let product = await prisma.catalogProduct.findUnique({ where: { id: productId } });
  const seed = DEFAULT_CATALOG_SEED[productId];
  if (!product && seed) {
    try {
      product = await prisma.catalogProduct.upsert({
        where: { id: productId },
        create: {
          id: productId,
          kind: seed.kind,
          title: seed.title,
          summary: seed.summary,
          amount: seed.amount,
          currency: seed.currency,
          active: true,
        },
        update: {},
      });
    } catch {
      product = await prisma.catalogProduct.findUnique({ where: { id: productId } });
    }
  } else if (product && seed?.syncAmount && (product.amount !== seed.amount || product.currency !== seed.currency)) {
    try {
      product = await prisma.catalogProduct.update({
        where: { id: productId },
        data: { amount: seed.amount, currency: seed.currency },
      });
    } catch {
      product = { ...product, amount: seed.amount, currency: seed.currency };
    }
  }
  if (!product || !product.active) throw new HttpError(404, "That product is not for sale.");
  return product;
}

export async function listPurchases(userId: string) {
  return prisma.productPurchase.findMany({
    where: { userId, paymentStatus: "paid" },
    include: { product: true },
    orderBy: { grantedAt: "desc" },
  });
}

function cleanNote(note: string | undefined): string | null {
  if (!note) return null;
  const trimmed = note.trim().slice(0, NOTE_LIMIT);
  return trimmed || null;
}

export async function buyProduct(user: AppUser, request: Request, input: { productId: string; method: "wallet" | "card"; note?: string }) {
  const product = await loadProduct(input.productId);
  const owned = await hasAccess(user.id, product.id);
  const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
  const decision = decideProductPayment({
    owned,
    method: input.method,
    bachsReady: bachsConfigured(),
    walletCurrency: wallet?.currency ?? null,
    productCurrency: product.currency,
    balance: wallet?.balance ?? null,
    amount: product.amount,
  });
  if (decision === "owned") return { alreadyOwned: true as const, productId: product.id };
  if (decision === "closed") throw new HttpError(503, "Card payments are not configured.");
  if (decision === "currency") {
    const detail = wallet
      ? `Your wallet is in ${wallet.currency}. This price is in ${product.currency}. Pay by card instead.`
      : `This price is in ${product.currency}. Pay by card.`;
    throw new HttpError(409, detail);
  }
  if (decision === "short") {
    throw new HttpError(402, "Your wallet does not have enough for this. Add money and try again.");
  }
  const reference = `buy_${crypto.randomUUID()}`;
  const note = cleanNote(input.note);
  if (decision === "grant") {
    try {
      const granted = await prisma.$transaction(async (tx) => {
        const again = await tx.productPurchase.findFirst({
          where: { userId: user.id, productId: product.id, paymentStatus: "paid" },
          select: { id: true },
        });
        if (again) return false;
        await debitWallet(tx, {
          userId: user.id,
          amount: product.amount,
          currency: product.currency,
          product: product.kind,
          kind: "PURCHASE",
          description: product.title,
          reference,
          externalType: "catalog_product",
          externalId: product.id,
        });
        await tx.productPurchase.create({
          data: {
            userId: user.id,
            productId: product.id,
            reference,
            amount: product.amount,
            currency: product.currency,
            method: "wallet",
            status: "paid",
            paymentStatus: "paid",
            note,
            grantedAt: new Date(),
          },
        });
        return true;
      });
      if (!granted) return { alreadyOwned: true as const, productId: product.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return { alreadyOwned: true as const, productId: product.id };
      }
      throw error;
    }
    return { alreadyOwned: false as const, granted: true as const, productId: product.id, reference };
  }
  const purchase = await prisma.productPurchase.create({
    data: {
      userId: user.id,
      productId: product.id,
      reference,
      amount: product.amount,
      currency: product.currency,
      method: "bachs",
      status: "open",
      note,
    },
  });
  try {
    const checkout = await createBachsCheckout(request, {
      amount: product.amount,
      currency: product.currency,
      reference,
      email: user.email,
      name: user.name ?? user.email,
      successPath: `/shop/return/${reference}`,
      cancelPath: `/shop/cancelled?reference=${reference}`,
      metadata: { reference, kind: product.kind, productId: product.id },
    });
    await prisma.productPurchase.update({ where: { id: purchase.id }, data: { checkoutId: checkout.checkoutId } });
    return { alreadyOwned: false as const, granted: false as const, productId: product.id, reference, checkoutUrl: checkout.checkoutUrl };
  } catch (error) {
    await prisma.productPurchase.update({ where: { id: purchase.id }, data: { status: "expired" } });
    throw error;
  }
}

export async function settleProductPurchase(reference: string, paid: { paid: boolean; amount: string; currency: string }, checkoutId: string) {
  const purchase = await prisma.productPurchase.findUnique({ where: { reference } });
  if (!purchase || purchase.paymentStatus === "paid") return;
  if (!paid.paid) return;
  if (!moneyEqual(purchase.amount, paid.amount) || purchase.currency.toUpperCase() !== paid.currency.toUpperCase()) {
    await prisma.productPurchase.update({
      where: { id: purchase.id },
      data: { status: "held", note: `Payment ${paid.amount} ${paid.currency} does not match ${purchase.amount} ${purchase.currency}.` },
    });
    return;
  }
  const owned = await hasAccess(purchase.userId, purchase.productId);
  if (owned) {
    await prisma.productPurchase.update({
      where: { id: purchase.id },
      data: { status: "held", checkoutId, note: "This account already has access. The payment was not applied again." },
    });
    return;
  }
  try {
    await prisma.productPurchase.updateMany({
      where: { id: purchase.id, paymentStatus: null },
      data: { paymentStatus: "paid", status: "paid", grantedAt: new Date(), checkoutId },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      await prisma.productPurchase.update({
        where: { id: purchase.id },
        data: { status: "held", checkoutId, note: "This account already has access. The payment was not applied again." },
      });
      return;
    }
    throw error;
  }
}

export async function expireProductPurchase(reference: string) {
  await prisma.productPurchase.updateMany({
    where: { reference, status: "open", paymentStatus: null },
    data: { status: "expired" },
  });
}
