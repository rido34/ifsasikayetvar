-- Toplu duyuru + isteğe bağlı telefon. Yalnızca ekleme: yeni boş (NULL) sütunlar ve yeni tablo; mevcut satırlar değişmez.
-- User.phone: +905XXXXXXXXX biçiminde, gizli (yalnızca sahibi ve admin görür). Benzersiz indeks NULL'lara izin verir (telefonsuz üyeler).
-- User.announceEmail: duyuruları e-posta ile alma tercihi (NULL = evet; 0 = hayır).
ALTER TABLE "User" ADD COLUMN "phone" TEXT;
ALTER TABLE "User" ADD COLUMN "announceEmail" BOOLEAN;
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "recipients" INTEGER NOT NULL DEFAULT 0,
    "emailed" INTEGER NOT NULL DEFAULT 0,
    "emailStatus" TEXT NOT NULL DEFAULT 'SKIPPED_OFF',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Announcement_createdAt_idx" ON "Announcement"("createdAt");
