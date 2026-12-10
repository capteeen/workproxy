-- AI Training Master Class. Fresh databases insert the discounted selling price.
-- The regular price (₦50,000) is a UI compare-at constant, not a column.
-- Apply this by hand. This database has no _prisma_migrations table.
-- Does not delete the old cohort row. It only turns that product off.

INSERT INTO "CatalogProduct" ("id", "kind", "title", "summary", "amount", "currency", "active", "updatedAt")
VALUES (
  'ai-training-masterclass',
  'course',
  'AI Training Master Class',
  'Self-paced AI training classes, quizzes, and a final exam. Module 1 is free to preview.',
  '30000.00',
  'NGN',
  true,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;

UPDATE "CatalogProduct"
SET "active" = false, "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'outlier-ai-mastery';
