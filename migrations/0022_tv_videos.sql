CREATE TABLE "TvVideo" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "storageKey" TEXT NOT NULL,
  "contentType" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
  "publishedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdById" TEXT NOT NULL
);
CREATE UNIQUE INDEX "TvVideo_storageKey_key" ON "TvVideo"("storageKey");
CREATE INDEX "TvVideo_status_publishedAt_idx" ON "TvVideo"("status", "publishedAt");
