-- Anonim paylaşım + profil (Hakkımda, fotoğraf, varsayılan avatar stili). Yalnızca ekleme: hepsi boş (NULL) başlayan sütunlar;
-- mevcut satırlar değişmez (NULL = anonim değil / varsayılan nötr avatar / biyografi yok).
ALTER TABLE "User" ADD COLUMN "bio" TEXT;
ALTER TABLE "User" ADD COLUMN "avatarKey" TEXT;
ALTER TABLE "User" ADD COLUMN "avatarStyle" TEXT;
ALTER TABLE "User" ADD COLUMN "anonymousDefault" BOOLEAN;
ALTER TABLE "Complaint" ADD COLUMN "anonymous" BOOLEAN;
ALTER TABLE "Comment" ADD COLUMN "anonymous" BOOLEAN;
