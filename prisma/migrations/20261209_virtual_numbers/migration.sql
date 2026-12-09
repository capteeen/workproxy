-- Virtual numbers shop. Creates new tables only. Does not alter or drop existing data.

CREATE TABLE "NumberRetailPlan" (
    "id" TEXT NOT NULL,
    "months" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "durationText" TEXT NOT NULL,
    "features" TEXT[] NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NumberRetailPlan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VirtualNumber" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "planLabel" TEXT NOT NULL,
    "months" INTEGER NOT NULL,
    "sellAmount" TEXT NOT NULL,
    "sellCurrency" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "supplierNumberId" TEXT,
    "supplierMonthly" TEXT,
    "supplierCurrency" TEXT,
    "e164" TEXT,
    "status" TEXT NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "demo" BOOLEAN NOT NULL DEFAULT false,
    "reference" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "VirtualNumber_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VirtualNumber_reference_key" ON "VirtualNumber"("reference");
CREATE INDEX "VirtualNumber_userId_createdAt_idx" ON "VirtualNumber"("userId", "createdAt");
CREATE INDEX "VirtualNumber_status_idx" ON "VirtualNumber"("status");

ALTER TABLE "VirtualNumber" ADD CONSTRAINT "VirtualNumber_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Starting retail prices, in naira. These are customer prices, not supplier costs.
INSERT INTO "NumberRetailPlan" ("id", "months", "label", "amount", "currency", "durationText", "features", "sortOrder", "updatedAt") VALUES
('1', 1, 'Monthly plan', '6000.00', 'NGN', '/1 month', ARRAY['1 month of calls and texts', 'Local number in the country you pick', 'Inbound calls and texts'], 1, CURRENT_TIMESTAMP),
('3', 3, 'Three months plan', '16000.00', 'NGN', '/3 months', ARRAY['3 months of calls and texts', 'Local number in the country you pick', 'Inbound calls and texts'], 2, CURRENT_TIMESTAMP),
('6', 6, 'Six months plan', '30000.00', 'NGN', '/6 months', ARRAY['6 months of calls and texts', 'Local number in the country you pick', 'Inbound calls and texts'], 3, CURRENT_TIMESTAMP),
('12', 12, '12 months plan', '55000.00', 'NGN', '/1 year', ARRAY['1 year of calls and texts', 'Local number in the country you pick', 'Inbound calls and texts'], 4, CURRENT_TIMESTAMP);
