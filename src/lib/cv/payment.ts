// CV generation is a catalog purchase. The price lives on the CatalogProduct
// row (updated to ₦5,000 in prisma/migrations/20261216_cv_tailoring_price and
// synced on load in src/lib/shop/purchase.ts). The shared Bachs webhook grants
// a ProductPurchase; this file does not talk to Bachs.

export const CV_PRODUCT_ID = "cv-tailoring";
export const CV_PRICE_AMOUNT = "5000.00";
export const CV_PRICE_CURRENCY = "NGN";
export const CV_BASE_CREDITS = 1;
export const CV_PROMO_BONUS_CREDITS = 3;
export const CV_TOTAL_CREDITS_PER_PURCHASE = CV_BASE_CREDITS + CV_PROMO_BONUS_CREDITS;

export type CvCreditSummary = {
  owned: boolean;
  purchasedPacks: number;
  baseCredits: number;
  bonusCredits: number;
  totalCredits: number;
  usedCredits: number;
  remainingCredits: number;
};

export function computeCvCredits(purchasedPacks: number, usedCredits: number): CvCreditSummary {
  const packs = Math.max(0, Math.floor(purchasedPacks));
  const used = Math.max(0, Math.floor(usedCredits));
  const baseCredits = packs * CV_BASE_CREDITS;
  const bonusCredits = packs * CV_PROMO_BONUS_CREDITS;
  const totalCredits = packs * CV_TOTAL_CREDITS_PER_PURCHASE;
  return {
    owned: packs > 0,
    purchasedPacks: packs,
    baseCredits,
    bonusCredits,
    totalCredits,
    usedCredits: used,
    remainingCredits: Math.max(0, totalCredits - used),
  };
}
