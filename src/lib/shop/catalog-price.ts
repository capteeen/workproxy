import "server-only";
import { prisma } from "@/lib/prisma";
import { priceOfferView, type PriceOfferView } from "./compare-at";

export async function loadCatalogOffer(productId: string): Promise<PriceOfferView | null> {
  try {
    const product = await prisma.catalogProduct.findUnique({
      where: { id: productId },
      select: { amount: true, currency: true, active: true },
    });
    if (!product?.active) return null;
    return priceOfferView(product.amount, product.currency, productId);
  } catch {
    return null;
  }
}
