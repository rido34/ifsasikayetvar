# Cloudflare'e yayına alma rehberi (ÜCRETSİZ plan)

> **Güncel durum (4 Aralık 2026):** Site **https://ifsasikayetvar.com** adresinde yayında (workers.dev adresi de çalışır) (Worker: `sikayethatti`, D1: `sikayet-db`).
> R2 etkin: **fotoğraf + video yükleme AÇIK** (R2 kovası `sikayet-uploads`, binding `UPLOADS`, `UPLOADS_ENABLED="true"`). Şikayet başına en fazla **5 fotoğraf (JPG/PNG/WEBP, 5 MB)** ve **1 video (MP4/MOV/WEBM, 50 MB)**.
> Aşağıdaki adımlar sıfırdan kurulum içindir. Worker adı `wrangler.jsonc`'de `sikayethatti`dir.

Bu proje **Cloudflare Workers** üzerinde çalışır (`@opennextjs/cloudflare`). Veritabanı **D1** (SQLite), fotoğraflar **R2** kovasıdır.
Aşağıdaki adımların hepsini **kendi bilgisayarınızda / bu klasörde** çalıştırırsınız. Bu rehber hazırlanırken hiçbir hesap açılmadı, hiçbir şey yayına alınmadı.

## 0. Ön bilgi: ücretsiz plan sınırları

| Kaynak | Ücretsiz limit | Not |
|---|---|---|
| Workers | 100.000 istek/gün, **10 ms CPU/istek**, **3 MB sıkıştırılmış** Worker boyutu | Bu proje **≈2,31 MB** (2363 KiB gzip), sınırın altında. Ölçüm: aşağıdaki "Paket boyutu" bölümü |
| D1 | 5 GB depolama, günlük 5 milyon satır okuma, 100.000 satır yazma | v1 için fazlasıyla yeterli |
| R2 | 10 GB depolama, ayda 1 milyon yazma / 10 milyon okuma | **R2'yi etkinleştirmek için Cloudflare hesabında ödeme yöntemi istenebilir.** Ücretsiz limitler içinde ücret çıkmaz |

**CPU sınırı uyarısı (önemli):** Şifre özeti PBKDF2 ile hesaplanır ve Workers bunu en fazla 100.000 tur destekler. Node'da ölçülen süre ≈13 ms'dir; yani üye ol / giriş yap istekleri ücretsiz planın 10 ms CPU sınırına yaklaşabilir.
Cloudflare 1102 hatası ("exceeded CPU time") görürseniz iki seçenek var:
1. `PBKDF2_ITERATIONS` değişkenini düşürün (ör. `30000`, alt sınır 10000). Mevcut kayıtlar bozulmaz, tur sayısı her şifre özetinin içinde saklıdır. Güvenlik biraz azalır (hız sınırlama zaten var).
2. Workers Paid planına geçin (5 $/ay): CPU sınırı 30 sn olur, boyut sınırı 10 MB olur.
Bu davranış yerelde `npm run preview` ile (workerd) çalıştı, ancak ücretsiz planın gerçek CPU ölçümü yapılamadı; canlıda ilk denemede kontrol edin.

## 1. Gereksinimler

- Node.js 20+ ve `npm install` (bu klasörde bir kez çalıştırın)
- Ücretsiz bir Cloudflare hesabı (https://dash.cloudflare.com/sign-up). Hesabı siz açarsınız.

## 2. Giriş

```bash
npx wrangler login        # tarayıcı açılır, Cloudflare hesabınızla izin verin
npx wrangler whoami       # doğrulama
```

## 3. D1 veritabanını oluşturun

```bash
npx wrangler d1 create sikayet-db
```

Çıktıdaki `database_id` değerini kopyalayıp **`wrangler.jsonc`** içindeki
`"database_id": "REPLACE_WITH_D1_DATABASE_ID"` satırına yazın. (Wrangler "yapılandırmaya ekleyeyim mi?" diye sorarsa **Hayır** deyin, bağlama zaten dosyada hazır.) `binding` adı **DB** olarak kalmalıdır.

## 4. R2 kovasını oluşturun (fotoğraflar)

```bash
npx wrangler r2 bucket create sikayet-uploads
```

Kova adı `sikayet-uploads`, binding adı `UPLOADS` (`wrangler.jsonc` içinde hazır). Kovayı **herkese açık yapmanıza gerek yok**; fotoğraflar uygulama üzerinden (`/api/uploads/...`) sunulur.

> **Not:** R2 henüz etkin değilse 4. adımı atlayın; `wrangler.jsonc`'deki `r2_buckets` satırı zaten yorumdadır ve `UPLOADS_ENABLED` `"false"`dır.

## 5. Veritabanı tablolarını canlıya uygulayın (migration)

```bash
npm run db:migrate:remote        # = wrangler d1 migrations apply DB --remote
```

`migrations/0001_init.sql` uygulanır. "Evet" diye onay isteyebilir.

## 6. Yönetici hesabını + kategorileri ekleyin (canlı tohum)

```bash
npm run seed:prod:remote
```

Bu komut:
- yalnızca **yönetici** (`ifsadolandiricisayfalar@gmail.com`) ve **kategorileri** ekler, sahte/demo veri eklemez,
- rastgele güçlü bir şifre üretir ve **`ADMIN_CREDENTIALS.txt`** dosyasına yazar (git'e girmez),
- tekrar çalıştırırsanız yönetici şifresini **sıfırlar** (yeni şifre aynı dosyaya yazılır).

Sonra üretilen SQL dosyasını silin: `rm -rf seed-out` (içinde şifre özeti var). `ADMIN_CREDENTIALS.txt` dosyasını güvenli bir yerde saklayın.

> `seed:demo:*` komutlarını canlıda **çalıştırmayın**; yalnızca yerel geliştirme içindir.

## 7. İlk dağıtım

```bash
npm run deploy                   # = opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

Çıktının sonunda adres görünür: `https://sikayet-platform.<hesap-alt-alanadı>.workers.dev`. Worker adını `wrangler.jsonc` içindeki `name` (ve `WORKER_SELF_REFERENCE.service`, ikisi aynı olmalı) ile değiştirebilirsiniz.

## 8. Secret ve değişkenleri ayarlayın

**Zorunlu secret (kodda/dosyada tutulmaz):**

```bash
openssl rand -hex 32             # çıkan 64 karakterlik değeri kopyalayın
npx wrangler secret put SESSION_SECRET     # değeri yapıştırın
```

**`wrangler.jsonc` → `vars`** (gizli olmayan değerler; değiştirip `npm run deploy` ile tekrar dağıtın):

| Değişken | Açıklama |
|---|---|
| `APP_URL` | Sitenin gerçek adresi (7. adımdaki workers.dev adresi veya kendi alan adınız). Doğrulama linkleri bunu kullanır |
| `CONTACT_EMAIL` | Yasal sayfalarda kullanılan iletişim adresi. Varsayılan: iletisim@ifsasikayetvar.com (sitede ayrıca destek@ifsasikayetvar.com gösterilir) |
| `ADMIN_NOTIFY_EMAIL` | Bildirimlerin gideceği adres. Varsayılan: ifsadolandiricisayfalar@gmail.com |
| `UPLOADS_ENABLED` | Fotoğraf/video yükleme: `"false"` = kapalı (R2 binding yoksa da kapalıdır) |
| `EMAIL_ENABLED` | E-posta ana şalteri (bölüm 10). Varsayılan `"false"`. Açılınca kayıtta e-posta doğrulaması da zorunlu olur |

**İsteğe bağlı:** `PBKDF2_ITERATIONS` (yukarıdaki CPU notu), `MAIL_FROM`.

`APP_URL`'i güncelledikten sonra tekrar: `npm run deploy`.

## Fotoğraf + video yükleme (R2) — AÇIK

Kurulum (yapıldı): R2 etkinleştirildi, kova `sikayet-uploads` oluşturuldu, `wrangler.jsonc` içinde `r2_buckets` bağlandı, `UPLOADS_ENABLED="true"`. Sıfırdan kurarsanız:

1. Dashboard → R2 Object Storage → etkinleştirin (ödeme yöntemi/fatura adresi istenir; ücretsiz limitler içinde ücret çıkmaz).
2. `npx wrangler r2 bucket create sikayet-uploads`
3. `wrangler.jsonc`: `"r2_buckets": [{ "binding": "UPLOADS", "bucket_name": "sikayet-uploads" }]` + `UPLOADS_ENABLED: "true"`.
4. Yeni tablo için: `npm run db:migrate:remote` (`migrations/0002_attachments.sql`), sonra `npm run deploy`.

**Nasıl çalışır:**
- Form, seçilen her dosyayı ayrı bir istekle `POST /api/uploads` adresine ham gövde olarak yükler (sunucu eylemi/multipart DEĞİL). Video belleğe alınmadan R2'ye akıtılır; fotoğraf bellekte işlenir ve EXIF/GPS bilgisi silinir.
- Doğrulama dosya imzasına (magic bytes) göre yapılır, tarayıcının content-type'ına güvenilmez: fotoğraf JPEG/PNG/WEBP, video MP4/MOV(QuickTime)/WEBM. HEIC/AVIF, HTML vb. reddedilir.
- Sınırlar: fotoğraf 5 MB (en çok 5), video 50 MB (en çok 1), saatte 40 yükleme/kullanıcı. Workers ücretsiz plan gövde sınırı 100 MB'tır; en büyük tek istek 50 MB.
- Yüklenen ek, şikayet gönderilene kadar "sahipsiz"dir (`Attachment.complaintId` boş); 24 saatten eski sahipsizler bir sonraki yüklemede temizlenir.
- `GET /api/uploads/<ad>`: yalnızca **onaylı (yayında)** şikayetin ekleri herkese açıktır; bekleyen/reddedilen/kaldırılan şikayetin eklerini sadece yönetici ve yükleyen görür (diğerlerine 404). `Range` (206) desteklenir, böylece iPhone/Safari videoyu oynatır. Dönüştürme (transcode) yapılmaz.
- Yönetici: `/admin` bekleyenler listesinde ve `/admin/sikayet/<id>` sayfasında fotoğraf/videoyu görür, "🗑 Eki sil" ile R2'den ve veritabanından siler.
- Kova herkese açık değildir; dosyalar yalnızca uygulama üzerinden sunulur.

## Wrangler girişi olmadan dağıtım (Cloudflare MCP bağlayıcısı)

Wrangler oturumu yoksa Worker, bağlayıcının `execute` aracıyla yüklenir (token üretilmez/kopyalanmaz). `scripts/mcp-deploy/` içindeki üretici kod, `.open-next` çıktısını (varlıklar + modüller) ve `deploy-config.json` bağlamalarını (D1, R2, değişkenler; `SESSION_SECRET` `keep_bindings` ile korunur) tek bir JS dosyasına çevirir:

```bash
npm run cf:build && npx wrangler deploy --dry-run --outdir /tmp/wr-out
python3 -m venv /tmp/bv && /tmp/bv/bin/pip install blake3
/tmp/bv/bin/python scripts/mcp-deploy/gen_payload.py /tmp/wr-out /tmp/deploy-code.js
# sonra execute aracına: code = "$file:/tmp/deploy-code.js"  (account_id = Cloudflare hesabı)
```

Veritabanı migration'ı da aynı araçla D1 `query` uç noktasından uygulanır (ve `d1_migrations` tablosuna satır eklenir). `wrangler.jsonc` ile `deploy-config.json` bağlamaları aynı tutulmalıdır.

**Not (eşzamanlılık):** Prisma istemcisi isolate içinde paylaşıldığından, aynı anda gelen birkaç istek Workers'ta "promise resolved from a different request context" hatasıyla askıda kalıp 500 verebiliyor, ayrıca Prisma başlatma CPU'su ağır. Bu yüzden `/api/uploads` (GET/POST/DELETE) Prisma kullanmaz, `src/lib/rawdb.ts` ile doğrudan D1'e hazır SQL gönderir.

## 9. Kontrol listesi

1. Adrese gidin: ana sayfa açılıyor mu? (şikayet yok, kategoriler var: beklenen)
2. `/giris` → `ADMIN_CREDENTIALS.txt`'deki e-posta + şifre → "Yönetim" paneli açılıyor mu?
3. Yeni bir hesapla kayıt olun, fotoğraflı bir şikayet yazın, admin panelinden onaylayın, ana sayfada göründüğünü doğrulayın.
4. Yeni sayfalar: `/yardim`, `/iletisim`, `/sifremi-unuttum`; bir şikayette Yorumlar ve 👍/👎 görünüyor mu? Admin → İletişim mesajları / Firma e-posta kayıtları sekmeleri.
5. Hata ayıklama için canlı log: `npx wrangler tail`

## 10. E-posta (şu an KAPALI: `EMAIL_ENABLED="false"`)

Tek ana şalter **`EMAIL_ENABLED`** (`wrangler.jsonc` ve `scripts/mcp-deploy/deploy-config.json`). `"false"` iken **hiçbir e-posta gönderilmez** ve site şöyle davranır:
- Şifre sıfırlama sayfası "e-posta gönderimi kapalı, İletişim'den yazın" der (token üretilmez).
- Kayıtta e-posta doğrulaması **istenmez** (üyeler otomatik doğrulanır; eski davranış). Mevcut üyeler doğrulanmış sayılır.
- Bildirimler (şikayet onay/ret, firma cevabı, yeni yorum, firmaya yeni şikayet) **yalnızca sitede** (Profil → Bildirimler) görünür.
- İletişim formu / içerik kaldırma / yeni şikayet bildirimleri yöneticiye e-posta atmaz, ama admin panelde durur.
- Firmaya giden "Hakkınızda şikayet var" e-postaları `SKIPPED_OFF` olarak kaydedilir (adminde **Firma e-posta kayıtları** sekmesi), gönderilmez.

`EMAIL_ENABLED="true"` yapılınca (ve bir sağlayıcı bağlıysa) hepsi birden açılır: kayıtta doğrulama zorunlu olur (doğrulamayan giriş yapar ama şikayet/cevap/yorum/oy/yükleme yapamaz), şifre sıfırlama çalışır, bildirim e-postaları gider. Sağlayıcı sırası (`src/lib/mail.ts`):

1. **Cloudflare Email Service** (`send_email` bağlaması adı `EMAIL`): gönderen alan adı **Cloudflare DNS'inde** olmalı ve *Onboard Domain* yapılmalı. **Workers Free planında yalnızca doğrulanmış hedef adreslere gönderilir; herkese gönderim Workers Paid ($5/ay) ister.** Alan adı artık Cloudflare'de (`ifsasikayetvar.com`), ama hesap Workers Free olduğundan herkese gönderim yine kapalı.
2. **Resend** (`RESEND_API_KEY` secret): ücretsiz plan günde 100 e-posta; **kendi alan adınızı doğrulamanız** gerekir.
3. `MAIL_PROVIDER="log"`: yalnızca test (metni konsola yazar, ASLA canlıda kullanmayın).

Açma adımları (alan adı alındıktan sonra, son adım): alan adını Cloudflare'e ekle → seçilen sağlayıcıyı kur → `MAIL_FROM` (`"İfşa Şikayetvar <bildirim@alanadiniz.com>"`) ve `APP_URL` değişkenlerini ayarla → `EMAIL_ENABLED` değerini `"true"` yap → dağıt. **Dikkat:** herkese gönderemeyen bir sağlayıcıyla (ör. Free plan Email Service) şalteri açmayın: doğrulama e-postası gitmeyen yeni üyeler işlem yapamaz.

Gönderim sınırları: şifre sıfırlama IP başına 5/saat, adres başına 3/saat; doğrulama tekrar gönderimi kullanıcı/IP başına 3/saat; firma e-postası şikayet başına en fazla 1 ve firma başına 24 saatte en çok 3; çıkış yapan (unsubscribe) adreslere asla gönderilmez.

## 10b. Robot doğrulaması (Cloudflare Turnstile, ücretsiz)

Kayıt, giriş, şifremi unuttum, iletişim, yorum ve şikayet gönderme formlarında. `TURNSTILE_SITEKEY` + `TURNSTILE_SECRET` **ikisi de** tanımlıysa açık, değilse kapalıdır (site eskisi gibi çalışır). Sunucu tarafı `siteverify` ile doğrulanır.
Etkinleştirme (Cloudflare bağlayıcısına **Turnstile Sites Write** izni verildikten sonra): `scripts/mcp-deploy/enable-turnstile.js` dosyasını `execute` aracına verin. Widget'ı oluşturur, iki değeri Worker secret'ı olarak yazar; yeniden dağıtım gerekmez (secret'lar `keep_bindings` ile korunur). Widget alan adları: ifsasikayetvar.com, www.ifsasikayetvar.com, workers.dev (script bunları kullanır). Yerel test için Cloudflare'in sabit test anahtarları: site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.

## 11. Alan adı: ifsasikayetvar.com (BAĞLI)

- `ifsasikayetvar.com` ve `www.ifsasikayetvar.com` Worker'a **Custom Domain** olarak bağlı (bağlayıcı: `PUT /accounts/{id}/workers/domains`, ortam `production`; DNS kayıtlarını ve sertifikayı Cloudflare kendi oluşturur).
- `www` → apex yönlendirmesi `src/middleware.ts` ile yapılır (301, yol + sorgu korunur). Cloudflare Redirect Rule için bağlayıcıda *Dynamic URL Redirects Write* izni yok; gerek de yok.
- workers.dev adresi çalışmaya devam eder; `canonical`, `og:url`, `robots.txt` ve `sitemap.xml` `APP_URL` (= `https://ifsasikayetvar.com`) değerini kullanır.
- **E-posta durumu (kontrol edildi):** Cloudflare Email Service, Workers Free planında yalnızca hesapta doğrulanmış hedef adreslere gönderir; herkese gönderim **Workers Paid ($5/ay)** ister. Bu yüzden `EMAIL_ENABLED="false"` bırakıldı. Ücretli plana geçilirse: Dashboard → Compute → Email Service → Email Sending → *Onboard Domain* (`ifsasikayetvar.com`; SPF/DKIM/DMARC DNS kayıtlarını Cloudflare ekler) → Worker'a `send_email` bağlaması `EMAIL` ekle (`deploy-config.json` bindings: `{ "type": "send_email", "name": "EMAIL" }`) → `MAIL_FROM="İfşa Şikayetvar <bildirim@ifsasikayetvar.com>"` → `EMAIL_ENABLED="true"` → dağıt. Kod varsayılan gönderen adresi `bildirim@ifsasikayetvar.com`'dur.
- **Gelen e-posta (Email Routing, ücretsiz):** destek@ / iletisim@ → ifsadolandiricisayfalar@gmail.com yönlendirmesi için Dashboard → Email → Email Routing'den kural eklenir ve hedef adres, Cloudflare'in gönderdiği doğrulama e-postasındaki bağlantıyla onaylanır. Bağlayıcıda Email Routing izinleri verilmediği için bu adım elle/izin sonrası yapılır.

## Paket boyutu (ücretsiz plan: 3 MB sıkıştırılmış)

Ölçüm komutu:

```bash
npm run cf:build
npx wrangler deploy --dry-run --outdir /tmp/wr-out     # "Total Upload ... / gzip: ..." satırı
```

Son ölçüm: **Total Upload 9504 KiB / gzip 2363 KiB (≈2,31 MB)**. Bunun 3,2 MB'ı Prisma sorgu derleyicisi `.wasm` dosyasıdır (sıkıştırılınca ≈0,9 MB). Sınırın altında ama **≈0,7 MB boşluk** var; çok büyük bağımlılık eklerseniz tekrar ölçün.

## Sık karşılaşılan sorunlar

- **"Cannot find database_id" / D1 hatası:** 3. adımdaki `database_id`'yi yazmadınız.
- **Tüm sayfalarda 500 / "SESSION_SECRET en az 32 karakter olmalı":** 8. adımdaki secret'ı ayarlamadınız.
- **Dosya yüklenmiyor:** R2 kovası `sikayet-uploads` adıyla oluşturulmamış, binding yok, `UPLOADS_ENABLED="false"` veya hesapta R2 etkin değil. Video "50 MB üstü" ise 413 döner.
- **Kayıt olunca "e-posta doğrulayın" ekranı geliyor ama e-posta gelmiyor:** `EMAIL_ENABLED` değerini `"false"` yapın (10. bölüm).
- **Giriş/kayıtta 1102 CPU hatası:** 0. bölümdeki CPU uyarısına bakın.

## Ana sayfa "Nabız" (canlı bölümler)

`/` ve `/canli` (tam ekran "Nabzı İzle"). Veri: `nabizData()` (src/lib/rawdb.ts) — tek D1 `batch` + 15 sn isolate önbelleği, Prisma yok. İstemci `/api/nabiz?n=8|20` adresini 25 sn (canlı ekranda 15 sn) aralıkla yoklar, sekme gizliyken durur. Sayaçlar yalnızca gerçek DB değerlerini gösterir; veri yoksa 0 / "—" ve boş durum kartları görünür.

## 12. Günlük rapor e-postası + ziyaret sayacı

Her gün 09:00 İstanbul (cron `0 6 * * *`) site, `ifsadolandiricisayfalar@gmail.com` adresine günlük rapor yollar (Email Routing `send_email` bağlaması `REPORT_EMAIL`, `EMAIL_ENABLED`'dan bağımsız). Worker girişi `worker/custom-worker.ts`. Ayrıntı ve dağıtım: `docs/daily-report.md`. Yönetimde `/admin?sekme=rapor` → "Raporu şimdi gönder". Migration 0012 (`DailyStats`, `DailyVisitor`).
