-- Kategori genişletme: mevcut 10 kaydın id/slug/ad/ikonu korunur.
-- sortOrder + groupName eklenir; yeni kategoriler INSERT OR IGNORE ile yazılır.
ALTER TABLE "Category" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 100;
ALTER TABLE "Category" ADD COLUMN "groupName" TEXT NOT NULL DEFAULT 'Diğer';

-- Mevcut kategorilerin yalnızca sıra ve grubu güncellenir.
UPDATE "Category" SET "sortOrder" = 10, "groupName" = 'Alışveriş' WHERE "id" = 'cateticaret';
UPDATE "Category" SET "sortOrder" = 30, "groupName" = 'Finans' WHERE "id" = 'catbanka';
UPDATE "Category" SET "sortOrder" = 60, "groupName" = 'Kargo & Ulaşım' WHERE "id" = 'catkargo';
UPDATE "Category" SET "sortOrder" = 130, "groupName" = 'İletişim & Dijital' WHERE "id" = 'cattelekom';
UPDATE "Category" SET "sortOrder" = 140, "groupName" = 'Turizm & Konaklama' WHERE "id" = 'catturizm';
UPDATE "Category" SET "sortOrder" = 150, "groupName" = 'Ev & Yaşam' WHERE "id" = 'catelektronik';
UPDATE "Category" SET "sortOrder" = 160, "groupName" = 'Yeme İçme' WHERE "id" = 'catyemeicme';
UPDATE "Category" SET "sortOrder" = 170, "groupName" = 'Kargo & Ulaşım' WHERE "id" = 'catulasim';
UPDATE "Category" SET "sortOrder" = 180, "groupName" = 'Sağlık & Bakım' WHERE "id" = 'catsaglik';
UPDATE "Category" SET "sortOrder" = 190, "groupName" = 'Eğitim' WHERE "id" = 'categitim';

-- Yeni kategoriler (id veya slug çakışırsa atlanır).
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catpazaryeri', 'Pazaryeri Siteleri', 'pazaryeri', '🏪', 20, 'Alışveriş');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catgsm', 'GSM Operatörleri', 'gsm', '📶', 40, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catinternet', 'İnternet Sağlayıcıları', 'internet', '🌐', 50, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catbahis', 'Bahis & Şans Oyunları', 'bahis', '🎲', 70, 'Diğer');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catgiyim', 'Giyim & Ayakkabı', 'giyim', '👗', 80, 'Alışveriş');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catbeyazesya', 'Beyaz Eşya', 'beyaz-esya', '🧺', 90, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catkamu', 'Belediye & Kamu', 'kamu', '🏛️', 100, 'Kamu & Enerji');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catyemeksiparis', 'Yemek Sipariş', 'yemek-siparis', '🛵', 110, 'Yeme İçme');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catdolandiricilik', 'Dolandırıcılık / Şüpheli Sayfalar', 'dolandiricilik', '🚨', 120, 'Diğer');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catmarket', 'Market & Zincir Mağazalar', 'market', '🏬', 200, 'Alışveriş');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catikinciel', 'İkinci El Alışveriş', 'ikinci-el', '♻️', 210, 'Alışveriş');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catkozmetik', 'Kozmetik & Kişisel Bakım', 'kozmetik', '💄', 220, 'Alışveriş');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catevcilhayvan', 'Evcil Hayvan', 'evcil-hayvan', '🐾', 230, 'Alışveriş');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catmobilya', 'Mobilya & Ev', 'mobilya', '🛋️', 240, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catceptelefonu', 'Cep Telefonu', 'cep-telefonu', '📲', 250, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catservis', 'Servis & Teknik Destek', 'servis', '🔧', 260, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catbeyazesyaservisi', 'Beyaz Eşya Servisi', 'beyaz-esya-servisi', '🛠️', 270, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catmobilyamontaj', 'Mobilya Montaj', 'mobilya-montaj', '🪛', 280, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('cattemizlik', 'Temizlik & Ev Hizmetleri', 'temizlik', '🧹', 290, 'Ev & Yaşam');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catodeme', 'Kredi Kartı & Ödeme', 'odeme', '💳', 300, 'Finans');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catsigorta', 'Sigorta', 'sigorta', '🛡️', 310, 'Finans');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catbireyselemeklilik', 'Bireysel Emeklilik', 'bireysel-emeklilik', '📈', 320, 'Finans');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catkripto', 'Kripto & Yatırım', 'kripto', '🪙', 330, 'Finans');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catdijitalplatform', 'Dijital Platform & Yayın', 'dijital-platform', '📺', 340, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catsosyalmedya', 'Sosyal Medya', 'sosyal-medya', '💬', 350, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catoyun', 'Oyun & Uygulama', 'oyun', '🎮', 360, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catyazilim', 'Yazılım & SaaS', 'yazilim', '☁️', 370, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catseriilan', 'Seri İlan Siteleri', 'seri-ilan', '📋', 380, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catisilanlari', 'İş İlanları & İK', 'is-ilanlari', '💼', 390, 'İletişim & Dijital');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('cathavayollari', 'Havayolları', 'havayollari', '🛫', 400, 'Kargo & Ulaşım');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catotobus', 'Otobüs Firmaları', 'otobus', '🚍', 410, 'Kargo & Ulaşım');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catarackiralama', 'Araç Kiralama', 'arac-kiralama', '🔑', 420, 'Turizm & Konaklama');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catotel', 'Otel & Konaklama', 'otel', '🏨', 430, 'Turizm & Konaklama');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catvize', 'Vize & Danışmanlık', 'vize', '🛂', 440, 'Turizm & Konaklama');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catbilet', 'Bilet & Etkinlik', 'bilet', '🎫', 450, 'Turizm & Konaklama');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catrestoran', 'Restoran & Kafe', 'restoran', '☕', 460, 'Yeme İçme');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catgida', 'Gıda & İçecek', 'gida', '🧃', 470, 'Yeme İçme');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catotomotiv', 'Otomotiv & Bayi', 'otomotiv', '🚗', 480, 'Otomotiv');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catemlak', 'Emlak & İnşaat', 'emlak', '🏠', 490, 'Kamu & Enerji');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('cattoki', 'Toplu Konut (TOKİ)', 'toki', '🏗️', 500, 'Kamu & Enerji');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catelektrik', 'Elektrik', 'elektrik', '⚡', 510, 'Kamu & Enerji');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catdogalgaz', 'Doğalgaz', 'dogalgaz', '🔥', 520, 'Kamu & Enerji');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catsu', 'Su', 'su', '💧', 530, 'Kamu & Enerji');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catuniversite', 'Üniversite', 'universite', '🏫', 540, 'Eğitim');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('cateczane', 'Eczane & İlaç', 'eczane', '💊', 550, 'Sağlık & Bakım');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catsporsalonu', 'Spor Salonu', 'spor-salonu', '🏋️', 560, 'Sağlık & Bakım');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catorganizasyon', 'Organizasyon & Düğün', 'organizasyon', '💒', 570, 'Diğer');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('categlence', 'Eğlence & Kültür', 'eglence', '🎭', 580, 'Diğer');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catistenmeyenarama', 'İstenmeyen Arama', 'istenmeyen-arama', '📵', 590, 'Diğer');
INSERT OR IGNORE INTO "Category" ("id", "name", "slug", "icon", "sortOrder", "groupName") VALUES ('catdiger', 'Diğer', 'diger', '📁', 600, 'Diğer');
