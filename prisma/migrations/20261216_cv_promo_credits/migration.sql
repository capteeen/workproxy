-- Tracks each completed CV generation so paying for CV tailoring enforces
-- the included 1 CV + 3 free promo bonus credits (4 generations total).
-- Idempotent and safe to run on existing databases.

CREATE TABLE IF NOT EXISTS "CvCreditUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "target" TEXT NOT NULL DEFAULT '',
    "model" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CvCreditUsage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CvCreditUsage_userId_createdAt_idx"
  ON "CvCreditUsage"("userId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "CvCreditUsage"
    ADD CONSTRAINT "CvCreditUsage_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "CvCreditUsage" ENABLE ROW LEVEL SECURITY;

UPDATE "CatalogProduct"
SET "summary" = 'Tailored Word & PDF CVs — pay ₦5,000 now and get 3 free bonus CV credits (4 generations total).',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'cv-tailoring';
