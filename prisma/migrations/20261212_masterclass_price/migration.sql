-- Master class selling price is ₦30,000. Only the amount changes.
-- Idempotent: a row already at 30000.00 is left untouched, including updatedAt.
-- Apply by hand if this database has no _prisma_migrations table.

UPDATE "CatalogProduct"
SET "amount" = '30000.00', "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'ai-training-masterclass'
  AND "amount" IS DISTINCT FROM '30000.00';
