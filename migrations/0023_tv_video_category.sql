-- İFŞA TV içerik türleri. Mevcut kayıtlar geriye dönük uyumluluk için PROGRAM olarak sınıflandırılır.
ALTER TABLE "TvVideo" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'PROGRAM';
CREATE INDEX "TvVideo_category_status_publishedAt_idx" ON "TvVideo"("category", "status", "publishedAt");
