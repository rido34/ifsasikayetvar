-- "Bana da oldu": üye başına bir kez (aç/kapa), yalnızca sayı herkese açık. Yalnızca ekleme.
-- meTooCount: denormalize sayaç (yeni şikayetlerde 0). meTooNotifiedAt / meTooNotifiedCount: yazara toplu bildirim (spam olmasın).
ALTER TABLE "Complaint" ADD COLUMN "meTooCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Complaint" ADD COLUMN "meTooNotifiedAt" DATETIME;
ALTER TABLE "Complaint" ADD COLUMN "meTooNotifiedCount" INTEGER;

CREATE TABLE "MeToo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MeToo_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MeToo_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MeToo_userId_complaintId_key" ON "MeToo"("userId", "complaintId");
CREATE INDEX "MeToo_complaintId_idx" ON "MeToo"("complaintId");
CREATE INDEX "Complaint_meTooCount_idx" ON "Complaint"("meTooCount");
