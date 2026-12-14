-- The Dispatch Bible course product (₦30,000 regular compare-at, ₦20,000 discounted selling price).
-- Idempotent: safe to run on any existing database.

INSERT INTO "CatalogProduct" ("id", "kind", "title", "summary", "amount", "currency", "active", "updatedAt")
VALUES (
  'dispatch-bible',
  'course',
  'The Dispatch Bible',
  '11-chapter independent freight dispatching manual, chapter quizzes, and 60-minute certification exam. Chapter 1 is free to preview.',
  '20000.00',
  'NGN',
  true,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;
