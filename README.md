# İfşa Şikayetvar: Tüketici Şikayet Platformu

Herkesin her firma hakkında şikayet yazabildiği, firmaların herkese açık cevap verdiği, Şikayetvar benzeri bir platform.

> Görünen ad `src/config/site.ts` içindeki `SITE_NAME` sabitinden gelir. Worker / D1 / kova / çerez / yol adları bundan bağımsızdır.
> **Canlıya alma:** [DEPLOY.md](./DEPLOY.md) (Cloudflare Workers + D1 + R2, ücretsiz plan).

## Özellikler

- **Üyelik:** E-posta + şifre (PBKDF2-SHA256 + iron-session şifreli çerez), e-posta doğrulama (aşağıya bakın), profil sayfası, kullanıcının kendi şikayetleri.
- **Şikayet yazma:** Firma arama (yoksa yeni firma eklenir), başlık, açıklama, kategori, isteğe bağlı **en fazla 5 fotoğraf** (JPG/PNG/WEBP, her biri 5 MB) ve **1 video** (MP4/MOV/WEBM, 50 MB).
- **Fotoğraf güvenliği:** Dosya imzası doğrulanır; **EXIF/GPS/XMP/yorum bilgileri silinir** (saf JS, Workers uyumlu; yalnızca yön bilgisi korunur). Video dosya imzasıyla doğrulanır, dönüştürülmez, `Range` (206) ile sunulur. Depolama: R2.
- **Kişisel veri koruması:** Telefon, TC kimlik no, IBAN, kart no, e-posta yazarken uyarı verilir ve kaydederken maskelenir.
- **Moderasyon:** Yeni şikayetler `PENDING`, onaylanana kadar herkese kapalı. Admin: onayla / reddet / düzenle / kaldır, "Şikayeti bildir" bildirimleri, içerik kaldırma talepleri, firma başvuruları, işlem kayıtları.
- **5651:** Her şikayet, cevap, bildirim ve talep için IP + zaman damgası saklanır (Cloudflare'de gerçek IP `cf-connecting-ip`'ten alınır).
- **Firma sayfaları:** Cevaplama oranı, çözülen sayısı, memnuniyet. Firma sayfayı sahiplenir (admin onaylı), herkese açık cevap verir.
- **Şifremi unuttum / e-posta doğrulama / bildirimler / firma e-postası / yorumlar / beğen-beğenme / yardım + iletişim / Turnstile:** bkz. DEPLOY.md bölüm 10 ve 10b. E-posta şalteri kapalıyken her şey siteye (bildirimler) ve admin paneline düşer.
- **Çözüldü + puan**, ana sayfa (son/popüler/arama/kategori/firma listesi), yasal sayfalar (**avukat kontrolü gerekli** taslakları) ve İçerik Kaldırma Talebi formu.
- **Hız sınırlama:** Üyelik 5/saat, giriş 10/15 dk, şikayet 5/saat, bildirim, talep ve başvuru için de sınırlar (D1 tablosu `RateLimit`).
- **Türkçe duyarsız arama:** "ŞİKAYET", "sikayet", "Şikayet" aynı sonucu verir (normalize edilmiş arama sütunları).

## Teknoloji

Next.js 15 (App Router) + TypeScript + Tailwind 4 · **Cloudflare Workers** (`@opennextjs/cloudflare`) · **D1** (SQLite) + Prisma 7 (`@prisma/adapter-d1`) · **R2** · Playwright.
Dosya sistemine yazılmaz (ne yerelde `next dev` ne canlıda); yerelde D1/R2'nin miniflare sürümü (`.wrangler/state`) kullanılır.

## Yerel geliştirme

```bash
npm install                      # prisma generate otomatik çalışır
cp .dev.vars.example .dev.vars   # SESSION_SECRET'i değiştirin (en az 32 karakter)
npm run db:reset:local           # yerel D1'e tabloları kurar (wrangler migrations)
npm run seed:demo:apply          # SAHTE demo verisi + yönetici (ADMIN_CREDENTIALS.local.txt)
npm run dev                      # http://localhost:3210  (yerel D1 + R2 ile)
```

- **Üretim benzeri test (workerd):** `npm run preview` → http://localhost:3211 (gerçek Workers çalışma zamanı).
- **Yönetici bilgileri:** `ADMIN_CREDENTIALS.local.txt` (yerel demo; canlı tohum `ADMIN_CREDENTIALS.txt` yazar; ikisi de git'e girmez). Yönetici e-postası `ifsadolandiricisayfalar@gmail.com`.
- **Yerel e-posta:** Varsayılan kapalı (`EMAIL_ENABLED` yok/false). E-posta akışlarını denemek için `.dev.vars` içine `EMAIL_ENABLED="true"` ve `MAIL_PROVIDER="log"` ekleyin: e-posta metinleri (doğrulama/sıfırlama linkleri dahil) sunucu konsoluna yazılır. Turnstile için Cloudflare test anahtarlarını `TURNSTILE_SITEKEY/SECRET` olarak ekleyin (DEPLOY.md 10b).
- **Veritabanını sıfırlama:** Önce dev/preview sunucusunu kapatın, sonra `npm run db:reset:local && npm run seed:demo:apply`.

### Testler

```bash
npm run test:unit                          # PII, Türkçe arama, şifre, EXIF temizleme
npm run test:e2e                           # dev sunucusu açıkken (http://localhost:3210)
APP_URL=http://localhost:3211 npm run test:e2e   # preview (workerd) açıkken
```

E2E: kayıt, doğrulama, şikayet (fotoğraf + maskeleme), R2'den geri okuma, admin onayı, yayın, Türkçe arama, firma sahiplenme, firma cevabı, çözüldü + puan, bildirim, kaldırma talebi, admin düzenleme, yetki, hız sınırlama. Ekran görüntüleri `screenshots-preview/` klasörüne yazılır.

## Veritabanı şeması değişince (migration)

D1'de Prisma migrate yerine Wrangler migration + `prisma migrate diff` kullanılır:

```bash
# 1) prisma/schema.prisma'yı düzenleyin
# 2) Yerel D1'e göre farkı SQL olarak üretin ve yeni migration dosyasına yazın
npx wrangler d1 migrations create DB ek_aciklama          # migrations/0002_ek_aciklama.sql oluşur
npm run -s db:diff >> migrations/0002_ek_aciklama.sql        # --from-local-d1 → şema farkı
# 3) Uygulayın
npm run db:migrate:local && npm run db:migrate:remote
npx prisma generate
```

## Ortam değişkenleri / binding'ler

| Ad | Tür | Açıklama |
|---|---|---|
| `DB` | D1 binding | Veritabanı (`wrangler.jsonc`) |
| `UPLOADS` | R2 binding (isteğe bağlı) | Ek kovası `sikayet-uploads`. Yoksa yükleme kapalıdır |
| `UPLOADS_ENABLED` | var | `"false"` ise yükleme kapalı (form alanı gizlenir, `/api/uploads` 404 döner) |
| `SESSION_SECRET` | **secret** | Oturum şifreleme anahtarı, ≥32 karakter (`wrangler secret put`; yerelde `.dev.vars`) |
| `APP_URL` | var | Sitenin adresi |
| `CONTACT_EMAIL` | var | Varsayılan iletisim@ifsasikayetvar.com (sitede ayrıca destek@ gösterilir) |
| `ADMIN_NOTIFY_EMAIL` | var | Varsayılan ifsadolandiricisayfalar@gmail.com |
| `EMAIL_ENABLED` | var | E-posta ana şalteri, varsayılan `"false"` (DEPLOY.md bölüm 10): kapalıyken e-posta yok, doğrulama istenmez, şifre sıfırlama kapalı |
| `EMAIL` | send_email binding (isteğe bağlı) | Cloudflare Email Service (alan adı gerekir) |
| `MAIL_FROM`, `RESEND_API_KEY` | var / secret | İsteğe bağlı: Resend ile gerçek e-posta (alan adı gerekir) |
| `MAIL_PROVIDER` | var | `"log"`: yalnızca test; e-posta metnini konsola yazar |
| `TURNSTILE_SITEKEY`, `TURNSTILE_SECRET` | secret | İkisi de varsa robot doğrulaması açık (DEPLOY.md 10b) |
| `PBKDF2_ITERATIONS` | var | İsteğe bağlı: şifre özeti tur sayısı (10.000–100.000) |

## Klasör yapısı

```
wrangler.jsonc            Worker + D1 + R2 ayarları
open-next.config.ts       OpenNext (Cloudflare) ayarı
migrations/               D1 migration SQL dosyaları
prisma/schema.prisma      Veritabanı şeması
scripts/seed.ts           Tohum SQL üreticisi (prod: yalnızca yönetici + kategori; demo: sahte veri)
src/lib/                  db (D1), password, image (EXIF), storage (R2), ratelimit, search, mail, env
src/app/actions/          Sunucu işlemleri
tests/                    unit.ts, e2e.ts, e2e-features.ts (yeni özellikler; e2e-features için başlığındaki komuta bakın)
```

## Bilinen eksikler

- Gerçek e-posta varsayılan olarak kapalı (alan adı + gönderim servisi gerekir; DEPLOY.md 10). Kapalıyken şifre sıfırlama çalışmaz, doğrulama istenmez, bildirimler yalnızca sitededir.
- Şifre sıfırlayınca açık oturumlar (çerezler) sona ermez (oturumlar durumsuz iron-session çerezidir).
- Hız sınırlama D1 tabanlı ve kesin atomik değil (v1 için yeterli). Turnstile bağlayıcı izniyle açılır (kapalıyken CAPTCHA yok).
- D1 etkileşimli transaction desteklemez; firma onayı adımları sırayla çalışır (atomik değil).
- Onay bekleyen şikayetin ekleri yalnızca yönetici ve yükleyene açıktır (onaylanınca herkese).
- PBKDF2 100.000 tur (Workers sınırı) OWASP'ın önerdiği 600.000 turun altındadır; ücretsiz planda CPU sınırı nedeniyle daha da düşürmek gerekebilir (bkz. DEPLOY.md).
- Yasal metinlerin tamamı **taslak**; avukat tarafından yazılmalı. Log saklama süreleri tanımsız.
