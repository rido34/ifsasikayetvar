-- Aktif oturum süresi: yalnızca oturum kimliği, üye ilişkisi, sayfa yolu ve aktif saniye tutulur.
-- Ham IP / user-agent tutulmaz. Heartbeat aralığı 30 sn; sunucu her aralıkta en fazla 60 sn ekler.
CREATE TABLE "SessionActivity" (
  "sessionKey" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT,
  "startedAt" INTEGER NOT NULL,
  "lastSeenAt" INTEGER NOT NULL,
  "activeSeconds" INTEGER NOT NULL DEFAULT 0,
  "lastPath" TEXT NOT NULL DEFAULT '/',
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL
);
CREATE INDEX "SessionActivity_userId_lastSeenAt_idx" ON "SessionActivity"("userId", "lastSeenAt");
CREATE INDEX "SessionActivity_lastSeenAt_idx" ON "SessionActivity"("lastSeenAt");
