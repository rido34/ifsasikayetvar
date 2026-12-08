-- CreateTable
CREATE TABLE "Attachment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "complaintId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Attachment_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Attachment_name_key" ON "Attachment"("name");
CREATE INDEX "Attachment_complaintId_idx" ON "Attachment"("complaintId");
CREATE INDEX "Attachment_userId_complaintId_idx" ON "Attachment"("userId", "complaintId");

-- Eski tek fotoğraf alanını (imagePath) yeni tabloya taşı
INSERT INTO "Attachment" ("id", "name", "kind", "contentType", "size", "userId", "complaintId")
SELECT 'legacy' || "id", "imagePath", 'PHOTO',
  CASE WHEN "imagePath" LIKE '%.png' THEN 'image/png' WHEN "imagePath" LIKE '%.webp' THEN 'image/webp' ELSE 'image/jpeg' END,
  0, "userId", "id"
FROM "Complaint" WHERE "imagePath" IS NOT NULL;
