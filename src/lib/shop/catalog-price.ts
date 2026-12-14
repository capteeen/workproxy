import "server-only";
import { prisma } from "@/lib/prisma";
import { priceOfferView, type PriceOfferView } from "./compare-at";

const FALLBACK_OFFER: Record<string, { amount: string; currency: string; kind: string; title: string; summary: string }> = {
  "dispatch-bible": {
    kind: "course",
    title: "The Dispatch Bible",
    summary: "11-chapter independent freight dispatching manual, chapter quizzes, and 60-minute certification exam. Chapter 1 is free to preview.",
    amount: "20000.00",
    currency: "NGN",
  },
};

export async function loadCatalogOffer(productId: string): Promise<PriceOfferView | null> {
  try {
    let product = await prisma.catalogProduct.findUnique({
      where: { id: productId },
      select: { amount: true, currency: true, active: true },
    });
    if (!product && FALLBACK_OFFER[productId]) {
      const seed = FALLBACK_OFFER[productId];
      product = await prisma.catalogProduct.upsert({
        where: { id: productId },
        create: { id: productId, ...seed, active: true },
        update: {},
        select: { amount: true, currency: true, active: true },
      });
    }
    if (!product?.active) return null;
    return priceOfferView(product.amount, product.currency, productId);
  } catch {
    const fallback = FALLBACK_OFFER[productId];
    return fallback ? priceOfferView(fallback.amount, fallback.currency, productId) : null;
  }
}
