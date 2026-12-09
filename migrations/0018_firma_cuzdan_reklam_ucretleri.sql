-- Firma cüzdanı: bakiye yalnızca ledger toplamından türetilir; istemci bakiyeyi doğrudan değiştiremez.
CREATE TABLE IF NOT EXISTS "CompanyWalletTransaction" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "companyId" TEXT NOT NULL,
  "type" TEXT NOT NULL CHECK ("type" IN ('TOPUP','AD_DEBIT','REFUND','ADMIN_ADJUSTMENT')),
  "amountKurus" INTEGER NOT NULL CHECK ("amountKurus" <> 0),
  "description" TEXT NOT NULL,
  "referenceId" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TEXT NOT NULL,
  UNIQUE ("type", "referenceId")
);
CREATE INDEX IF NOT EXISTS "CompanyWalletTransaction_company_created_idx"
  ON "CompanyWalletTransaction" ("companyId", "createdAt");

CREATE TABLE IF NOT EXISTS "CompanyWalletTopUpRequest" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "amountKurus" INTEGER NOT NULL CHECK ("amountKurus" BETWEEN 10000 AND 100000000),
  "paymentReference" TEXT NOT NULL,
  "note" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','APPROVED','REJECTED')),
  "adminNote" TEXT,
  "decidedById" TEXT,
  "decidedAt" TEXT,
  "createdAt" TEXT NOT NULL,
  UNIQUE ("paymentReference")
);
CREATE INDEX IF NOT EXISTS "CompanyWalletTopUpRequest_status_created_idx"
  ON "CompanyWalletTopUpRequest" ("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CompanyWalletTopUpRequest_company_created_idx"
  ON "CompanyWalletTopUpRequest" ("companyId", "createdAt");

CREATE TABLE IF NOT EXISTS "AdPlacementPrice" (
  "placement" TEXT PRIMARY KEY NOT NULL,
  "pricePerDayKurus" INTEGER NOT NULL CHECK ("pricePerDayKurus" >= 0),
  "updatedById" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL
);
