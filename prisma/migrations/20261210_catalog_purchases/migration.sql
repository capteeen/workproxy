-- One-off catalog purchases and a checkout id for card-paid virtual numbers.
-- Creates and adds columns only. Does not alter or drop existing rows.
-- RLS is enabled with no policies, matching production: the app connects
-- through Prisma as the database owner, which bypasses RLS.

CREATE TABLE "CatalogProduct" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "amount" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CatalogProduct_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProductPurchase" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "checkoutId" TEXT,
    "amount" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "paymentStatus" TEXT,
    "note" TEXT,
    "grantedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProductPurchase_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CatalogProduct_kind_active_idx" ON "CatalogProduct"("kind", "active");
CREATE UNIQUE INDEX "ProductPurchase_reference_key" ON "ProductPurchase"("reference");
CREATE UNIQUE INDEX "ProductPurchase_checkoutId_key" ON "ProductPurchase"("checkoutId");
CREATE INDEX "ProductPurchase_userId_productId_idx" ON "ProductPurchase"("userId", "productId");
CREATE INDEX "ProductPurchase_userId_productId_paymentStatus_idx" ON "ProductPurchase"("userId", "productId", "paymentStatus");
CREATE INDEX "ProductPurchase_status_idx" ON "ProductPurchase"("status");
CREATE UNIQUE INDEX "ProductPurchase_one_paid_grant"
  ON "ProductPurchase"("userId", "productId")
  WHERE "paymentStatus" = 'paid';

ALTER TABLE "ProductPurchase" ADD CONSTRAINT "ProductPurchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductPurchase" ADD CONSTRAINT "ProductPurchase_productId_fkey" FOREIGN KEY ("productId") REFERENCES "CatalogProduct"("id") ON UPDATE CASCADE;

ALTER TABLE "CatalogProduct" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ProductPurchase" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "VirtualNumber" ADD COLUMN "checkoutId" TEXT;
CREATE UNIQUE INDEX "VirtualNumber_checkoutId_key" ON "VirtualNumber"("checkoutId");

INSERT INTO "CatalogProduct" ("id", "kind", "title", "summary", "amount", "currency", "active", "updatedAt") VALUES
('outlier-ai-mastery', 'course', 'Outlier AI Mastery', 'Two-week academy course. Access is granted when payment is confirmed.', '100000.00', 'NGN', true, CURRENT_TIMESTAMP),
('assessment-managed', 'service', 'Onboarding Assessment Writing (managed)', 'Done-for-you assessment when Work Proxy manages the account.', '60000.00', 'NGN', true, CURRENT_TIMESTAMP),
('assessment-standalone', 'service', 'Onboarding Assessment Writing', 'Standalone assessment writing.', '100000.00', 'NGN', true, CURRENT_TIMESTAMP),
('registration-managed', 'service', 'Managed Account Registration (managed)', 'Platform registration when Work Proxy manages the account.', '60000.00', 'NGN', true, CURRENT_TIMESTAMP),
('registration-standalone', 'service', 'Managed Account Registration', 'Standalone platform registration.', '120000.00', 'NGN', true, CURRENT_TIMESTAMP),
('training', 'service', 'Professional Tasker Training', 'Tasker training. Same price with or without account management.', '100000.00', 'NGN', true, CURRENT_TIMESTAMP),
('rdp-starter', 'rdp', 'RDP Starter', 'First month of the Starter remote desktop. Renewal is arranged separately.', '20.00', 'USD', true, CURRENT_TIMESTAMP),
('rdp-pro', 'rdp', 'RDP Professional', 'First month of the Professional remote desktop. Renewal is arranged separately.', '30.00', 'USD', true, CURRENT_TIMESTAMP),
('rdp-elite', 'rdp', 'RDP Elite', 'First month of the Elite remote desktop. Renewal is arranged separately.', '40.00', 'USD', true, CURRENT_TIMESTAMP);
