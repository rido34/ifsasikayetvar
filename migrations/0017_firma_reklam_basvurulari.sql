CREATE TABLE IF NOT EXISTS "CompanyAdRequest" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "platform" TEXT NOT NULL CHECK ("platform" IN ('WEBSITE','INSTAGRAM','FACEBOOK','TIKTOK','YOUTUBE')),
  "placement" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "bodyText" TEXT NOT NULL,
  "targetUrl" TEXT NOT NULL,
  "mediaType" TEXT NOT NULL CHECK ("mediaType" IN ('IMAGE','VIDEO')),
  "mediaKey" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','APPROVED','REJECTED','PUBLISHED')),
  "adminNote" TEXT,
  "startAt" TEXT,
  "endAt" TEXT,
  "createdAt" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS "CompanyAdRequest_company_created_idx" ON "CompanyAdRequest" ("companyId", "createdAt");
CREATE INDEX IF NOT EXISTS "CompanyAdRequest_status_created_idx" ON "CompanyAdRequest" ("status", "createdAt");
