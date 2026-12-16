// CV generation is a catalog purchase. The price lives on the CatalogProduct
// row (updated to ₦5,000 in prisma/migrations/20261216_cv_tailoring_price and
// synced on load in src/lib/shop/purchase.ts). The shared Bachs webhook grants
// a ProductPurchase; this file does not talk to Bachs.

export const CV_PRODUCT_ID = "cv-tailoring";
export const CV_PRICE_AMOUNT = "5000.00";
export const CV_PRICE_CURRENCY = "NGN";
