// CV generation is a catalog purchase. The price lives on the CatalogProduct
// row seeded in prisma/migrations/20261211_cv_tailoring_product. The shared
// Bachs webhook grants a ProductPurchase; this file does not talk to Bachs.

export const CV_PRODUCT_ID = "cv-tailoring";
