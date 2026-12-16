-- CV tailoring is a catalog product, bought with the wallet or a Bachs card.
-- The earlier CvCheckout table was never applied to production, so this
-- migration does not create or drop it. Apply after 20261210_catalog_purchases.

INSERT INTO "CatalogProduct" ("id", "kind", "title", "summary", "amount", "currency", "active", "updatedAt")
VALUES (
    'cv-tailoring',
    'cv',
    'CV tailoring',
    'One tailored CV, as Word and PDF, after your details are confirmed.',
    '5000.00',
    'NGN',
    true,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;
