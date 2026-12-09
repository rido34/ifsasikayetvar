CREATE TABLE IF NOT EXISTS "AdEvent" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "slot" TEXT NOT NULL,
  "eventType" TEXT NOT NULL CHECK ("eventType" IN ('impression','click')),
  "createdAt" TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS "AdEvent_createdAt_idx" ON "AdEvent" ("createdAt");
CREATE INDEX IF NOT EXISTS "AdEvent_slot_event_created_idx" ON "AdEvent" ("slot", "eventType", "createdAt");

CREATE TABLE IF NOT EXISTS "AdInquiry" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "company" TEXT NOT NULL,
  "contactName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "website" TEXT,
  "message" TEXT NOT NULL,
  "requestedPlacement" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','CONTACTED','APPROVED','REJECTED')),
  "createdAt" TEXT NOT NULL,
  "updatedAt" TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS "AdInquiry_status_createdAt_idx" ON "AdInquiry" ("status", "createdAt");
