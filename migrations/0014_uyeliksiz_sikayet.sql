-- Üyeliksiz şikayet gönderimleri için yalnızca ekleme yapan, mevcut kayıtları değiştirmeyen alanlar.
ALTER TABLE "Complaint" ADD COLUMN "guestSubmission" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Complaint" ADD COLUMN "guestName" TEXT;
ALTER TABLE "Complaint" ADD COLUMN "guestEmail" TEXT;
