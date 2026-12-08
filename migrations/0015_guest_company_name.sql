-- Misafir şikayetlerinde yeni firma adı onay aşamasına kadar şikayet üzerinde tutulur.
ALTER TABLE "Complaint" ADD COLUMN "guestCompanyName" TEXT;
