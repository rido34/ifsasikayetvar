-- Ücretli "Premium firma" paketi (ücretsiz onaylı firma rozetinden ✔ ayrı). Yalnızca ekleme: yeni boş (NULL) sütunlar + yeni tablolar.
-- Company.premiumUntil: premium bitiş anı (NULL = yok; okunurken şimdiden büyükse aktif). premiumNoticeFor: "3 gün kaldı" bildiriminin gönderildiği bitiş değeri.
-- Company.coverKey: firma sayfası kapak görseli (R2 "covers/<coverKey>"; yalnızca premium aktifken gösterilir).
ALTER TABLE "Company" ADD COLUMN "premiumUntil" DATETIME;
ALTER TABLE "Company" ADD COLUMN "premiumNoticeFor" DATETIME;
ALTER TABLE "Company" ADD COLUMN "coverKey" TEXT;
-- Öncelikli destek: premium firma adına açılan mesajlarda firma kimliği (NULL = üye mesajı).
ALTER TABLE "SupportTicket" ADD COLUMN "companyId" TEXT;

-- Firma "Ödemeyi yaptım" başvuruları. status: PENDING | APPROVED | REJECTED
CREATE TABLE "FirmPremiumRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderNo" TEXT NOT NULL,
    "payerName" TEXT NOT NULL,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rejectReason" TEXT,
    "decidedById" TEXT,
    "decidedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FirmPremiumRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FirmPremiumRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "FirmPremiumRequest_status_createdAt_idx" ON "FirmPremiumRequest"("status", "createdAt");
CREATE INDEX "FirmPremiumRequest_companyId_idx" ON "FirmPremiumRequest"("companyId");
CREATE UNIQUE INDEX "FirmPremiumRequest_orderNo_active" ON "FirmPremiumRequest"("orderNo") WHERE "status" != 'REJECTED';

-- Premium firma cevap şablonları (firma başına en çok 20).
CREATE TABLE "ReplyTemplate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReplyTemplate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ReplyTemplate_companyId_idx" ON "ReplyTemplate"("companyId");
