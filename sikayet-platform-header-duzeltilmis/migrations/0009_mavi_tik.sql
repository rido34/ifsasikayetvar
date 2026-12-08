-- Ücretli "Doğrulanmış üye" (mavi tik). Yalnızca ekleme: yeni boş (NULL) sütunlar + yeni tablolar; mevcut satırlar değişmez.
-- User.verifiedUntil: mavi tikin bitiş anı (NULL = yok; okunurken şimdiden büyükse aktiftir).
-- User.verifiedNoticeFor: "3 gün kaldı" bildiriminin gönderildiği verifiedUntil değeri (aynı süre için tekrar bildirmemek için).
ALTER TABLE "User" ADD COLUMN "verifiedUntil" DATETIME;
ALTER TABLE "User" ADD COLUMN "verifiedNoticeFor" DATETIME;
-- Mavi tik avantajları (hepsi NULL = kullanılmamış): lastFeaturedAt = son "öne çıkarma" anı (ayda 1),
-- coverKey = kapak fotoğrafı (R2 "covers/<coverKey>"), ringColor = avatar halkası rengi, showcase = vitrin rozet kimlikleri (virgülle, en çok 3).
ALTER TABLE "User" ADD COLUMN "lastFeaturedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "coverKey" TEXT;
ALTER TABLE "User" ADD COLUMN "ringColor" TEXT;
ALTER TABLE "User" ADD COLUMN "showcase" TEXT;
-- Öne çıkan şikayet: bu andan önce ana sayfada ve listelerde "Öne çıkan" olarak gösterilir.
ALTER TABLE "Complaint" ADD COLUMN "featuredUntil" DATETIME;
CREATE INDEX "Complaint_featuredUntil_idx" ON "Complaint"("featuredUntil");

-- Yönetimden ayarlanan basit anahtar/değer ayarları (ör. shopierUrl).
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- "Ödemeyi yaptım" başvuruları. status: PENDING | APPROVED | REJECTED
CREATE TABLE "BlueTickRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "orderNo" TEXT NOT NULL,
    "payerName" TEXT NOT NULL,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rejectReason" TEXT,
    "decidedById" TEXT,
    "decidedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BlueTickRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "BlueTickRequest_status_createdAt_idx" ON "BlueTickRequest"("status", "createdAt");
CREATE INDEX "BlueTickRequest_userId_idx" ON "BlueTickRequest"("userId");
-- Aynı sipariş numarası ikinci kez kullanılamaz (reddedilenler hariç: yanlış yazıldıysa yeniden başvurulabilir).
CREATE UNIQUE INDEX "BlueTickRequest_orderNo_active" ON "BlueTickRequest"("orderNo") WHERE "status" != 'REJECTED';

-- Öncelikli destek: doğrulanmış üyeden yöneticiye mesaj. status: NEW | DONE. reply: yöneticinin cevabı (üyeye site içi bildirim gider).
CREATE TABLE "SupportTicket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "reply" TEXT,
    "repliedAt" DATETIME,
    "repliedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SupportTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "SupportTicket_status_createdAt_idx" ON "SupportTicket"("status", "createdAt");
CREATE INDEX "SupportTicket_userId_idx" ON "SupportTicket"("userId");

-- Firma hatırlatmaları ("cevap bekleniyor"): ayda en çok 3 (üye başına) kotası için kayıt.
CREATE TABLE "FirmReminder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "complaintId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FirmReminder_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FirmReminder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "FirmReminder_userId_createdAt_idx" ON "FirmReminder"("userId", "createdAt");
CREATE INDEX "FirmReminder_complaintId_createdAt_idx" ON "FirmReminder"("complaintId", "createdAt");
