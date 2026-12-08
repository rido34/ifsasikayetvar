-- Firma logosu (R2 anahtarı: logos/<ad>) ve firma sahiplenme belgeleri (R2: claims/<ad>, yalnızca yönetici görür).
-- Yalnızca ekleme: mevcut tablo/veri değişmez.
ALTER TABLE "Company" ADD COLUMN "logoKey" TEXT;

CREATE TABLE "ClaimDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "claimRequestId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClaimDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClaimDocument_claimRequestId_fkey" FOREIGN KEY ("claimRequestId") REFERENCES "ClaimRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ClaimDocument_name_key" ON "ClaimDocument"("name");
CREATE INDEX "ClaimDocument_claimRequestId_idx" ON "ClaimDocument"("claimRequestId");
CREATE INDEX "ClaimDocument_userId_idx" ON "ClaimDocument"("userId");
