import "server-only";
import { prisma } from "@/lib/prisma";
import { priceOfferView, type PriceOfferView } from "./compare-at";
import { CV_PRICE_AMOUNT, CV_PRICE_CURRENCY, CV_PRODUCT_ID } from "@/lib/cv/payment";

const FALLBACK_OFFER: Record<string, { amount: string; currency: string; kind: string; title: string; summary: string; syncAmount?: boolean }> = {
  "dispatch-bible": {
    kind: "course",
    title: "The Dispatch Bible",
    summary: "11-chapter independent freight dispatching manual, chapter quizzes, and 60-minute certification exam. Chapter 1 is free to preview.",
    amount: "30000.00",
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

export async function loadCatalogOffer(productId: string): Promise<PriceOfferView | null> {
  const seed = FALLBACK_OFFER[productId];
  try {
    let product = await prisma.catalogProduct.findUnique({
      where: { id: productId },
      select: { amount: true, currency: true, active: true },
    });
    if (!product && seed) {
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
        select: { amount: true, currency: true, active: true },
      });
    } else if (product && seed?.syncAmount && (product.amount !== seed.amount || product.currency !== seed.currency)) {
      product = await prisma.catalogProduct.update({
        where: { id: productId },
        data: { amount: seed.amount, currency: seed.currency },
        select: { amount: true, currency: true, active: true },
      });
    }
    if (!product?.active) return null;
    return priceOfferView(product.amount, product.currency, productId);
  } catch {
    return seed ? priceOfferView(seed.amount, seed.currency, productId) : null;
  }
}
