-- 3 ücretli firma paketi (Standart / Profesyonel / Kurumsal). Yalnızca ekleme: yeni boş (NULL) sütunlar.
-- Company.planTier: aktif paketin kodu (STANDART | PROFESYONEL | KURUMSAL). NULL + aktif premiumUntil = eski "Premium firma" = PROFESYONEL.
-- Company.premiumUntil paket bitiş anı olarak kullanılmaya devam eder (30 gün aylık, 365 gün yıllık; otomatik yenileme yok).
ALTER TABLE "Company" ADD COLUMN "planTier" TEXT;
-- FirmPremiumRequest: başvurulan paket ve dönem (MONTHLY | YEARLY). NULL = eski kayıt = PROFESYONEL / MONTHLY.
ALTER TABLE "FirmPremiumRequest" ADD COLUMN "planTier" TEXT;
ALTER TABLE "FirmPremiumRequest" ADD COLUMN "period" TEXT;
