-- CV tailoring selling price is ₦5,000. Only the amount changes.
-- Idempotent: inserts if missing, or updates if the stored amount differs.
-- Apply by hand if this database has no _prisma_migrations table.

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
ON CONFLICT ("id") DO UPDATE
SET "amount" = '5000.00', "currency" = 'NGN', "updatedAt" = CURRENT_TIMESTAMP
WHERE "CatalogProduct"."amount" IS DISTINCT FROM '5000.00'
   OR "CatalogProduct"."currency" IS DISTINCT FROM 'NGN';
