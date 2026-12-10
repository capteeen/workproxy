-- Proxy resale orders, delivered proxies, payments, and shop markup.

CREATE TABLE "ProxyShopSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "markupPercent" TEXT NOT NULL DEFAULT '30',
    "markupFixed" TEXT NOT NULL DEFAULT '0',
    "fxRate" TEXT NOT NULL DEFAULT '1600',
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProxyShopSetting_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProxyOrder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "serviceLabel" TEXT NOT NULL,
    "planId" TEXT,
    "planLabel" TEXT,
    "config" JSONB NOT NULL,
    "supplierCost" TEXT NOT NULL,
    "supplierCurrency" TEXT NOT NULL,
    "fxRate" TEXT NOT NULL,
    "markupPercent" TEXT NOT NULL,
    "markupFixed" TEXT NOT NULL,
    "sellAmount" TEXT NOT NULL,
    "sellCurrency" TEXT NOT NULL,
    "priceSource" TEXT NOT NULL,
    "paidVia" TEXT NOT NULL DEFAULT 'wallet',
    "status" TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "fulfilmentError" TEXT,
    "supplierOrderId" TEXT,
    "supplierPayload" JSONB,
    "testMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProxyOrder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProxyInstance" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "supplierProxyId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "networkType" TEXT,
    "proxyType" TEXT,
    "countryCode" TEXT,
    "publicIp" TEXT,
    "connectIp" TEXT,
    "ipVersion" TEXT,
    "httpPort" INTEGER,
    "httpsPort" INTEGER,
    "socks5Port" INTEGER,
    "username" TEXT,
    "password" TEXT,
    "whitelistedIps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ispName" TEXT,
    "bandwidthTotal" TEXT,
    "bandwidthUsed" TEXT,
    "autoExtendEnabled" BOOLEAN,
    "expiresAt" TIMESTAMP(3),
    "supplierCreatedAt" TIMESTAMP(3),
    "maintenanceWindowId" TEXT,
    "maintenanceStartsAt" TIMESTAMP(3),
    "maintenanceEndsAt" TIMESTAMP(3),
    "sample" BOOLEAN NOT NULL DEFAULT false,
    "raw" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProxyInstance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProxyPayment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "proxyInstanceId" TEXT,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "checkoutId" TEXT,
    "amount" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "supplierCost" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "paymentStatus" TEXT,
    "fulfilmentStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "heldReason" TEXT,
    "testMode" BOOLEAN NOT NULL DEFAULT false,
    "periodInMonths" INTEGER,
    "bandwidthGb" INTEGER,
    "fulfilmentError" TEXT,
    "paidAt" TIMESTAMP(3),
    "fulfilledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProxyPayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BillingWebhookEvent" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BillingWebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Wallet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "balance" TEXT NOT NULL DEFAULT '0.00',
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Wallet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WalletTransaction" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "balanceAfter" TEXT,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reference" TEXT NOT NULL,
    "checkoutId" TEXT,
    "externalType" TEXT,
    "externalId" TEXT,
    "heldReason" TEXT,
    "testMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "postedAt" TIMESTAMP(3),
    CONSTRAINT "WalletTransaction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Wallet_userId_key" ON "Wallet"("userId");
CREATE UNIQUE INDEX "WalletTransaction_reference_key" ON "WalletTransaction"("reference");
CREATE UNIQUE INDEX "WalletTransaction_checkoutId_key" ON "WalletTransaction"("checkoutId");
CREATE INDEX "WalletTransaction_userId_createdAt_idx" ON "WalletTransaction"("userId", "createdAt");
CREATE INDEX "WalletTransaction_walletId_createdAt_idx" ON "WalletTransaction"("walletId", "createdAt");
CREATE INDEX "WalletTransaction_status_idx" ON "WalletTransaction"("status");
CREATE INDEX "WalletTransaction_product_idx" ON "WalletTransaction"("product");

ALTER TABLE "Wallet" ADD CONSTRAINT "Wallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WalletTransaction" ADD CONSTRAINT "WalletTransaction_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "ProxyInstance_supplierProxyId_key" ON "ProxyInstance"("supplierProxyId");
CREATE UNIQUE INDEX "ProxyPayment_reference_key" ON "ProxyPayment"("reference");
CREATE UNIQUE INDEX "ProxyPayment_checkoutId_key" ON "ProxyPayment"("checkoutId");

CREATE INDEX "ProxyOrder_userId_createdAt_idx" ON "ProxyOrder"("userId", "createdAt");
CREATE INDEX "ProxyOrder_status_idx" ON "ProxyOrder"("status");
CREATE INDEX "ProxyOrder_supplierOrderId_idx" ON "ProxyOrder"("supplierOrderId");
CREATE INDEX "ProxyInstance_orderId_idx" ON "ProxyInstance"("orderId");
CREATE INDEX "ProxyInstance_status_idx" ON "ProxyInstance"("status");
CREATE INDEX "ProxyPayment_orderId_idx" ON "ProxyPayment"("orderId");
CREATE INDEX "ProxyPayment_proxyInstanceId_idx" ON "ProxyPayment"("proxyInstanceId");
CREATE INDEX "ProxyPayment_userId_createdAt_idx" ON "ProxyPayment"("userId", "createdAt");
CREATE INDEX "ProxyPayment_status_idx" ON "ProxyPayment"("status");

ALTER TABLE "ProxyOrder" ADD CONSTRAINT "ProxyOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProxyInstance" ADD CONSTRAINT "ProxyInstance_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ProxyOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProxyPayment" ADD CONSTRAINT "ProxyPayment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ProxyOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProxyPayment" ADD CONSTRAINT "ProxyPayment_proxyInstanceId_fkey" FOREIGN KEY ("proxyInstanceId") REFERENCES "ProxyInstance"("id") ON DELETE SET NULL ON UPDATE CASCADE;
