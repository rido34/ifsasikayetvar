# İfşa Şikayetvar – Günlük rapor e-postası (site kendisi gönderir)

**Ne:** Her gün **09:00 İstanbul (06:00 UTC, cron `0 6 * * *`)** Worker `sikayethatti` raporu hazırlar ve `ifsadolandiricisayfalar@gmail.com` adresine yollar. Gmail/connector kullanılmaz.

## Parçalar
- `worker/custom-worker.ts`: OpenNext işleyicisini sarar. `fetch` → sayfa isteklerinde ziyaret sayacı (`ctx.waitUntil`), `scheduled` → `sendDailyReport(env, "cron")`. `wrangler.jsonc` `main` bunu gösterir; `deploy-config.json` `main_module: custom-worker.js`.
- `src/lib/daily-report.ts`: rapor SQL'i (yalnızca SELECT, `docs/daily-report.sql` ile aynı), HTML + düz metin, MIME, gönderim. Sonuç `Setting` tablosunda `dailyReportLast` anahtarına yazılır.
- `src/lib/visits.ts`: ziyaret sayacı. `DailyStats(date, pageViews, visitors)` + `DailyVisitor(day, hash)` (migration 0012). Hash = SHA-256(SESSION_SECRET|gün|IP|UA) ilk 32 hex; ham IP/UA saklanmaz; gün İstanbul günü. Sayılanlar: GET, 200, `text/html`, bot olmayan UA, `/admin` `/api` `/_next` dışı, RSC/prefetch değil. `DailyVisitor` 3 günden eskisi her rapor çalışmasında silinir.
- `src/app/api/admin-rapor/route.ts` (POST, yalnızca ADMIN, aynı-origin) + `/admin?sekme=rapor` sekmesi: "Raporu şimdi gönder" düğmesi, son gönderim durumu, güncel sayılar. `?json=1` JSON döner.
- `scripts/verify-rapor.ts [--send]`: canlıda yönetici girişiyle sekmeyi açar/düğmeye basar (şifreyi ADMIN_CREDENTIALS.txt'den okur).

## Gönderim
- Cloudflare **Email Routing `send_email` bağlaması** `REPORT_EMAIL` (`destination_address` = ifsadolandiricisayfalar@gmail.com). Workers Free'de çalışır; yalnızca doğrulanmış hedefe gider. Ham MIME + `new EmailMessage(from, to, raw)`.
- Gönderen: `rapor@ifsasikayetvar.com` (alan adında Email Routing açık: MX/SPF/DKIM kayıtları var).
- `EMAIL_ENABLED` bayrağından BAĞIMSIZ (o bayrak üye e-postaları içindir, kapalı kalır).
- Konu: `İfşa Şikayetvar Günlük Rapor – GG.AA.YYYY`.

## Dağıtım
`npm run cf:build` → `npx wrangler deploy --dry-run --outdir /tmp/wr-out` → `gen_payload.py` (+ `--probe`/`--need`, bkz. DEPLOY.md) → connector `execute`. Cron ayrı: `scripts/mcp-deploy/set-cron.js` (bir kez; sonraki dağıtımlar korur). Migration 0012 connector ile D1'e uygulanıp `d1_migrations`'a işlendi.

## Veri sözlüğü (24 saat = `datetime("createdAt") >= datetime('now','-1 day')`)
Üye, şikayet (yeni/toplam/bekleyen/yayında/çözülen), firma cevabı, yorum, "Bana da oldu", firma, mavi tik / premium başvuruları, dikkat bildirimi, açık bildirim, kaldırma talebi, iletişim, destek.

## Notlar
- Ziyaretçi sayımı **04.12.2026**'da başladı; öncesi yok. Cloudflare GraphQL analytics'e site bağımlı değil (token yok).
- Çalışma süresi sınırı (Free: 10 ms CPU) nedeniyle sayaç `waitUntil`'de tek `batch` ile yazar; nadir kayıplar olabilir (hata `Setting.visitError`'a yazılır).
- Hata ayıklama: `npx wrangler tail` ya da admin sekmesinde "Son gönderim".
