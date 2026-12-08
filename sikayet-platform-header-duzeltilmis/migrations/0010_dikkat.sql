-- "Dikkat" (dolandırıcı uyarı) listesi. Yalnızca ekleme: yeni tablolar; mevcut veriler değişmez.
-- ScamEntry: kind = PHONE | IBAN | WEBSITE | SOCIAL; value = normalize edilmiş değer (aramada birebir eşleşme).
-- status: PENDING (herkese kapalı) | REVIEW ("İnceleniyor", herkese açık) | APPROVED ("Onaylı uyarı") | HIDDEN (yönetici gizledi) | REJECTED.
-- reportCount = yönetici onaylı bildirim sayısı.
CREATE TABLE "ScamEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "hiddenReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "ScamEntry_kind_value_key" ON "ScamEntry"("kind", "value");
CREATE INDEX "ScamEntry_status_updatedAt_idx" ON "ScamEntry"("status", "updatedAt");
CREATE INDEX "ScamEntry_value_idx" ON "ScamEntry"("value");

-- Üye bildirimi: bir kayda, en az bir yayındaki şikayete bağlı. Üye başına kayıt başına bir bildirim. status: PENDING | APPROVED | REJECTED
CREATE TABLE "ScamReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entryId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "complaintIds" TEXT NOT NULL,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScamReport_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "ScamEntry" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScamReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ScamReport_entryId_userId_key" ON "ScamReport"("entryId", "userId");
CREATE INDEX "ScamReport_status_createdAt_idx" ON "ScamReport"("status", "createdAt");

-- İtiraz / kaldırma talebi (kaydın sahibi olduğunu söyleyen kişi). status: NEW | DONE
CREATE TABLE "ScamObjection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "decision" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScamObjection_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "ScamEntry" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ScamObjection_status_createdAt_idx" ON "ScamObjection"("status", "createdAt");
