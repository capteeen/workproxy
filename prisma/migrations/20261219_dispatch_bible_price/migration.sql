-- Dispatch Bible selling price is ₦30,000 (compare-at ₦50,000 lives in code).
-- Idempotent: inserts if missing, or updates if the stored amount differs.
-- Apply by hand if this database has no _prisma_migrations table.

INSERT INTO "CatalogProduct" ("id", "kind", "title", "summary", "amount", "currency", "active", "updatedAt")
VALUES (
  'dispatch-bible',
  'course',
  'The Dispatch Bible',
  'Independent freight dispatching manual, chapter quizzes, and 60-minute certification exam. Chapter 1 is free to preview.',
  '30000.00',
  'NGN',
  true,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO UPDATE
SET "amount" = '30000.00', "currency" = 'NGN', "updatedAt" = CURRENT_TIMESTAMP
WHERE "CatalogProduct"."amount" IS DISTINCT FROM '30000.00'
   OR "CatalogProduct"."currency" IS DISTINCT FROM 'NGN';
