-- Günlük ziyaret sayacı (çerezsiz, ham IP saklanmaz). Yalnızca ek tablolar: mevcut tablolara dokunmaz.
-- DailyStats: İstanbul gününe göre sayfa görüntüleme + tekil ziyaretçi sayısı.
-- DailyVisitor: o günün tekil ziyaretçi özetleri (SHA-256(tuz + gün + IP + UA) ilk 32 hex). Tekilleştirme içindir; eski günler cron ile silinir.
CREATE TABLE "DailyStats" (
    "date" TEXT NOT NULL PRIMARY KEY,
    "pageViews" INTEGER NOT NULL DEFAULT 0,
    "visitors" INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE "DailyVisitor" (
    "day" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    PRIMARY KEY ("day", "hash")
) WITHOUT ROWID;
