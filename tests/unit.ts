// Birim testleri: kişisel veri maskeleme, Türkçe arama normalizasyonu, şifre özeti, fotoğraf EXIF temizleme.
// Çalıştırma: npm run test:unit
import sharp from "sharp"; // yalnızca testte EXIF'li örnek üretmek için (uygulamada sharp YOKTUR)
import { detectPII, maskPII } from "../src/lib/pii";
import { normalizeTr } from "../src/lib/search";
import { hashPassword, verifyPassword } from "../src/lib/password";
import { sanitizeImage } from "../src/lib/image";
import { sniffVideo } from "../src/lib/media";
import { turnstileEnabled, verifyTurnstile } from "../src/lib/turnstile";
import { mailEnabled, mailProvider, parseMailFrom, sendMail, sendMailDetailed } from "../src/lib/mail";
import { hmacHex, randomToken, safeEqual, sha256Hex } from "../src/lib/util";
import { canInteract } from "../src/lib/access";
import { checkClaimDomain, websiteDomain } from "../src/lib/domain";
import { isPdf, MAX_LOGO_BYTES } from "../src/lib/media";
import { BLUETICK_DAYS, DEFAULT_PRICE_TL, canFeatureThisMonth, extendVerified, isRingColor, isVerified, monthStartTR, nextMonthStartTR, normalizeOrderNo, parsePriceTl, remindersLeft, shouldRemindExpiry, validShopierUrl } from "../src/lib/verified";
import { SHOWCASE_MAX, earnedBadges, parseShowcase } from "../src/lib/badges";
import { MAX_PHOTOS, MAX_PHOTOS_VERIFIED, photoLimit } from "../src/lib/media";
import { cleanTemplate, fillTemplate, DEFAULT_FIRM_PRICE_TL, isPremium, extendPremium } from "../src/lib/premium";
import { addWeeks, isoWeekOf, parseWeekSlug, weekLabel, weekOfLocalDay, weekRange, weekSlug, weeksInYear } from "../src/lib/isoweek";
import { computeScorecard, formatHours, gradeOf, speedScore } from "../src/lib/scorecard";
import { complaintShareStatus, complaintShareText } from "../src/lib/share";
import { loadFaces, measure, wrap } from "../src/lib/og/image";
import { classifyQuery, displayScam, maskScam, normalizeIban, normalizePhone, normalizeSocial, normalizeWebsite, parseComplaintRefs } from "../src/lib/scam";
import { ANON_NAME, publicAuthor, sanitizeBio } from "../src/lib/author";
import { formatTrMobile, normalizeTrMobile } from "../src/lib/phone";
import { sanitizePlain } from "../src/lib/text";
import { DEFAULT_MONTHLY_TL, TIER_PERKS, activeTier, hasTier, parsePeriod, parseTier, planKey, renewalDue, resolvePlans, yearlySaving } from "../src/lib/plans";
import { previousMonthTR } from "../src/lib/firm-summary-pure";
import { meTooNotifyText, shouldNotifyMeToo } from "../src/lib/metoo";
import { canInteractWithComplaint } from "../src/lib/sample-content";
import { parseApprovedDateRange } from "../src/lib/date-range";

let fail = 0;
const ok = (name: string, c: boolean, info = "") => { if (!c) fail++; console.log(`${c ? "✅" : "❌"} ${name}${info ? " — " + info : ""}`); };

async function main() {
  // Şikâyet tarih filtresi: seçilen bitiş günü dahil edilir.
  const dateRange = parseApprovedDateRange("2026-12-01", "2026-12-10");
  ok("Tarih filtresi: başlangıç günü dahil", dateRange?.start?.toISOString() === "2026-12-01T00:00:00.000Z");
  ok("Tarih filtresi: bitiş günü tamamen dahil", dateRange?.endExclusive?.toISOString() === "2026-12-11T00:00:00.000Z");
  ok("Tarih filtresi: yalnızca başlangıç tarihi", parseApprovedDateRange("2026-12-01")?.start?.toISOString() === "2026-12-01T00:00:00.000Z");
  ok("Tarih filtresi: geçersiz takvim tarihi reddedilir", parseApprovedDateRange("2026-02-30") === null);
  ok("Tarih filtresi: ters tarih aralığı reddedilir", parseApprovedDateRange("2026-12-11", "2026-12-10") === null);

  // Temsili içerik: kullanıcı etkileşimlerine kapalı, gerçek kayıtlar normal etkileşime açık.
  ok("Örnek şikâyetlerde etkileşim kapalı", !canInteractWithComplaint(true));
  ok("Gerçek şikâyetlerde etkileşim politikası açık", canInteractWithComplaint(false));

  // PII
  const t = "Bana 0532 123 45 67, TC 12345678950, IBAN TR12 0006 1005 1978 6457 8413 26, kart 4543 1234 5678 9012, ali@ornek.com";
  const m = maskPII(t).text;
  ok("PII: telefon/TC/IBAN/kart/e-posta maskeleniyor", !/0532 123|12345678950|TR12 0006|4543 1234 5678|ali@ornek/.test(m), m);
  ok("PII: IBAN için yanlış 'kart' uyarısı yok", !detectPII("IBAN TR12 0006 1005 1978 6457 8413 26").includes("Kart numarası"));
  ok("PII: normal metinde uyarı yok", detectPII("Sipariş no 2024001, 3 haftadır bekliyorum, fiyat 1.250 TL").length === 0);

  // Türkçe normalize
  ok("Arama: İSTANBUL = istanbul = Istanbul", normalizeTr("İSTANBUL") === "istanbul" && normalizeTr("Istanbul") === "istanbul" && normalizeTr("ıspanak") === "ispanak");
  ok("Arama: ŞİKAYET ÇÖZÜM ĞÜ → sikayet cozum gu", normalizeTr("ŞİKAYET ÇÖZÜM ĞÜ") === "sikayet cozum gu");

  // Şifre
  const h = await hashPassword("Gizli-Sifre-123");
  ok("Şifre: doğru şifre doğrulanıyor", await verifyPassword("Gizli-Sifre-123", h));
  ok("Şifre: yanlış şifre reddediliyor", !(await verifyPassword("yanlis", h)));
  ok("Şifre: PBKDF2 tur sayısı alt sınır altında reddedilir", !(await verifyPassword("Gizli-Sifre-123", h.replace("$100000$", "$9999$"))));
  ok("Şifre: PBKDF2 tur sayısı üst sınır üstünde reddedilir", !(await verifyPassword("Gizli-Sifre-123", h.replace("$100000$", "$100001$"))));
  ok("Şifre: aşırı tur sayısı PBKDF2 çalıştırmadan reddedilir", !(await verifyPassword("x", h.replace("$100000$", "$999999999$"))));
  ok("Şifre: bozuk algoritma / alan sayısı reddedilir", !(await verifyPassword("x", "scrypt$100000$a$b")) && !(await verifyPassword("x", h + "$extra")));
  ok("Şifre: bozuk salt / hash uzunluğu reddedilir", !(await verifyPassword("x", "pbkdf2$100000$YQ==$YQ==")) && !(await verifyPassword("x", "pbkdf2$100000$%%%$%%%")));
  ok("Şifre: aşırı uzun parola ve hash reddedilir", !(await verifyPassword("x".repeat(101), h)) && !(await verifyPassword("x", "a".repeat(257))));
  ok("Şifre: her seferinde farklı tuz", h !== (await hashPassword("Gizli-Sifre-123")));
  const t0 = performance.now(); await verifyPassword("x", h); ok("Şifre: PBKDF2 süresi", true, `${(performance.now() - t0).toFixed(0)} ms (Node'da)`);

  // Fotoğraf
  const base = sharp({ create: { width: 64, height: 32, channels: 3, background: "#c33" } });
  const exif = { IFD0: { Make: "GizliMarka", Model: "GizliModel" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "29/1 0/1 0/1" } };
  const jpg = await base.clone().jpeg().withMetadata({ orientation: 6, exif }).toBuffer();
  const before = await sharp(jpg).metadata();
  ok("EXIF: örnek JPEG'te EXIF + GPS var", !!before.exif && Buffer.from(before.exif).includes("GizliMarka"));
  const cj = sanitizeImage(new Uint8Array(jpg))!;
  const after = await sharp(Buffer.from(cj.bytes)).metadata();
  const raw = Buffer.from(cj.bytes);
  ok("EXIF: JPEG'te marka/model/GPS silindi", !raw.includes("GizliMarka") && !raw.includes("GizliModel") && !raw.includes("GPS"), `${jpg.length} → ${raw.length} bayt`);
  ok("EXIF: yalnızca Orientation korundu (6)", after.orientation === 6 && after.width === 64 && after.height === 32);
  const png = await base.clone().png().withMetadata({ exif: { IFD0: { Make: "GizliPng" } } }).toBuffer();
  const cp = sanitizeImage(new Uint8Array(png))!;
  ok("EXIF: PNG geçerli ve eXIf silindi", cp.type === "image/png" && !Buffer.from(cp.bytes).includes("GizliPng") && (await sharp(Buffer.from(cp.bytes)).metadata()).width === 64);
  const webp = await base.clone().webp().withExif({ IFD0: { Make: "GizliWebp" } }).toBuffer();
  const cw = sanitizeImage(new Uint8Array(webp))!;
  ok("EXIF: WebP geçerli ve EXIF silindi", cw.type === "image/webp" && !Buffer.from(cw.bytes).includes("GizliWebp") && (await sharp(Buffer.from(cw.bytes)).metadata()).width === 64);
  ok("Fotoğraf: sahte dosya (imza yok) reddediliyor", sanitizeImage(new TextEncoder().encode("<script>alert(1)</script> bu bir resim degil")) === null);
  ok("Fotoğraf: bozuk JPEG reddediliyor", sanitizeImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x05, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])) === null);

  // Video imzaları
  const box = (brand: string) => Uint8Array.from([0, 0, 0, 0x18, ...Buffer.from("ftyp" + brand), 0, 0, 0, 0, ...Buffer.from("isom"), ...Buffer.alloc(40)]);
  ok("Video: mp4 (isom) tanınıyor", sniffVideo(box("isom"))?.type === "video/mp4");
  ok("Video: mov (qt) tanınıyor", sniffVideo(box("qt  "))?.type === "video/quicktime");
  ok("Video: HEIC görüntü kapsayıcısı video sayılmıyor", sniffVideo(box("heic")) === null);
  const webm = Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 1, 0x42, 0xf7, 0x81, 1, 0x42, 0x82, 0x84, ...Buffer.from("webm"), ...Buffer.alloc(30)]);
  ok("Video: webm tanınıyor", sniffVideo(webm)?.type === "video/webm");
  ok("Video: matroska reddediliyor", sniffVideo(Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, ...Buffer.from("matroska"), ...Buffer.alloc(40)])) === null);
  ok("Video: metin/HTML dosyası reddediliyor", sniffVideo(new TextEncoder().encode("<html><script>alert(1)</script></html>".padEnd(64))) === null);
  ok("Video: PNG video sayılmıyor", sniffVideo(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, ...Buffer.alloc(40)])) === null);

  // Token yardımcıları
  ok("sha256: bilinen değer", (await sha256Hex("abc")) === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  ok("hmac: aynı girdi aynı çıktı, farklı anahtar farklı", (await hmacHex("k", "m")) === (await hmacHex("k", "m")) && (await hmacHex("k", "m")) !== (await hmacHex("k2", "m")));
  ok("safeEqual", safeEqual("abc", "abc") && !safeEqual("abc", "abd") && !safeEqual("abc", "abcd"));
  const rt = randomToken();
  ok("randomToken: 48 hex, her seferinde farklı", /^[0-9a-f]{48}$/.test(rt) && rt !== randomToken());

  // Turnstile (fetch taklit edilir)
  const realFetch = globalThis.fetch;
  const fd = (t?: string) => { const f = new FormData(); if (t !== undefined) f.set("cf-turnstile-response", t); return f; };
  delete process.env.TURNSTILE_SECRET; delete process.env.TURNSTILE_SITEKEY;
  ok("Turnstile: anahtar yoksa KAPALI ve geçer", !turnstileEnabled() && (await verifyTurnstile(fd())) === null);
  process.env.TURNSTILE_SITEKEY = "site"; process.env.TURNSTILE_SECRET = "gizli";
  let sent = "";
  globalThis.fetch = (async (_u: unknown, init: RequestInit) => { sent = String(init.body); return Response.json({ success: sent.includes("response=iyi") }); }) as typeof fetch;
  ok("Turnstile: jeton yoksa reddedilir", (await verifyTurnstile(fd())) !== null && (await verifyTurnstile(fd(""))) !== null);
  ok("Turnstile: geçerli jeton kabul, secret + remoteip gönderilir", (await verifyTurnstile(fd("iyi"), "1.2.3.4")) === null && sent.includes("secret=gizli") && sent.includes("remoteip=1.2.3.4"));
  ok("Turnstile: geçersiz jeton reddedilir", (await verifyTurnstile(fd("kotu"))) !== null);
  globalThis.fetch = (async () => { throw new Error("ağ"); }) as typeof fetch;
  ok("Turnstile: ağ hatasında kapalı kalır (reddeder)", (await verifyTurnstile(fd("iyi"))) !== null);
  globalThis.fetch = realFetch;
  delete process.env.TURNSTILE_SECRET; delete process.env.TURNSTILE_SITEKEY;

  // E-posta gönderen adres ayrıştırması
  const parsedFrom = parseMailFrom("İfşa Şikayetvar Destek <destek@ifsasikayetvar.com>");
  ok("E-posta gönderen: görünen ad ve adres ayrılır", parsedFrom.name === "İfşa Şikayetvar Destek" && parsedFrom.email === "destek@ifsasikayetvar.com");
  const malformedFrom = parseMailFrom("geçersiz gönderen");
  ok("E-posta gönderen: bozuk biçimde güvenli varsayılan ad kullanılır", malformedFrom.name === "İfşa Şikayetvar" && malformedFrom.email === "geçersiz gönderen");

  // E-posta soyutlaması / şalter
  delete process.env.EMAIL_ENABLED; delete process.env.MAIL_PROVIDER; delete process.env.RESEND_API_KEY; delete process.env.BREVO_API_KEY;
  ok("E-posta: varsayılan KAPALI, sendMail false döner", !mailEnabled() && mailProvider() === null && (await sendMail("a@b.com", "x", "y")) === false);
  process.env.EMAIL_ENABLED = "true";
  ok("E-posta: şalter açık ama sağlayıcı yoksa yine kapalı", !mailEnabled());
  process.env.BREVO_API_KEY = "test-brevo-key";
  ok("E-posta: Brevo anahtarı varsa Brevo seçilir", mailProvider() === "brevo");
  const realMailFetch = globalThis.fetch;
  let brevoRequest = "";
  let brevoCalls = 0;
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
    brevoRequest = String(url) + " " + String(init?.headers && (init.headers as Record<string, string>)["api-key"]) + " " + String(init?.body);
    return new Response(null, { status: 201 });
  }) as typeof fetch;
  ok("E-posta: Brevo API'ye doğru uç nokta ve gövdeyle gönderir", await sendMail("a@b.com", "Konu", "İçerik") && brevoRequest.includes("api.brevo.com/v3/smtp/email") && brevoRequest.includes('"email":"a@b.com"') && brevoRequest.includes('"textContent":"İçerik"'));
  process.env.MAIL_FROM = "İfşa Şikayetvar Destek <destek@ifsasikayetvar.com>";
  process.env.MAIL_FROM_FALLBACK = "Yedek Gönderen <yedek@ifsasikayetvar.com>";
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    brevoCalls++;
    const body = JSON.parse(String(init?.body)) as { sender: { email: string; name: string } };
    if (brevoCalls === 1) return new Response(JSON.stringify({ message: "sender not verified" }), { status: 400 });
    brevoRequest = JSON.stringify(body);
    return new Response(null, { status: 201 });
  }) as typeof fetch;
  const fallbackResult = await sendMailDetailed("a@b.com", "Konu", "İçerik");
  ok("E-posta: Brevo reddinde MAIL_FROM_FALLBACK ile tekrar dener", fallbackResult.ok && brevoCalls === 2 && brevoRequest.includes('"email":"yedek@ifsasikayetvar.com"') && brevoRequest.includes('"name":"Yedek Gönderen"'));
  delete process.env.MAIL_FROM; delete process.env.MAIL_FROM_FALLBACK;
  globalThis.fetch = realMailFetch;
  delete process.env.BREVO_API_KEY;
  process.env.RESEND_API_KEY = "k";
  ok("E-posta: Brevo yoksa Resend anahtarı varsa resend", mailProvider() === "resend");
  process.env.MAIL_PROVIDER = "log";
  ok("E-posta: log sağlayıcısı (yalnızca test)", mailProvider() === "log" && (await sendMail("a@b.com", "x", "y")) === true);
  process.env.EMAIL_ENABLED = "false";
  ok("E-posta: şalter kapalıyken her şey kapalı", !mailEnabled());
  ok("Doğrulama: e-posta kapalıyken doğrulanmamış kullanıcı da işlem yapabilir (eski davranış)", canInteract({ emailVerified: null }));
  process.env.EMAIL_ENABLED = "true";
  ok("Doğrulama: e-posta açıkken doğrulanmamış yapamaz, doğrulanmış yapabilir", !canInteract({ emailVerified: null }) && canInteract({ emailVerified: new Date() }));
  delete process.env.EMAIL_ENABLED; delete process.env.MAIL_PROVIDER; delete process.env.RESEND_API_KEY; delete process.env.BREVO_API_KEY;

  // Sahiplenme: e-posta alan adı / firma sitesi eşleşmesi
  ok("Alan adı: www ve yol atılır", websiteDomain("https://www.Firma.com.tr/hakkimizda") === "firma.com.tr" && websiteDomain("firma.com") === "firma.com" && websiteDomain("") === null);
  ok("Alan adı: aynı alan adı eşleşir", checkClaimDomain("ayse@firma.com.tr", "https://www.firma.com.tr").status === "match");
  ok("Alan adı: alt alan adı eşleşir", checkClaimDomain("ayse@mail.firma.com", "firma.com").status === "match");
  ok("Alan adı: benzer ama farklı alan adı eşleşmez", checkClaimDomain("ayse@evilfirma.com", "firma.com").status === "mismatch" && checkClaimDomain("ayse@firma.com.evil.com", "firma.com").status === "mismatch");
  ok("Alan adı: ücretsiz e-posta ve eksik site", checkClaimDomain("ayse@gmail.com", "firma.com").status === "free" && checkClaimDomain("ayse@firma.com", null).status === "no-site");
  ok("Belge: PDF imzası", isPdf(new TextEncoder().encode("%PDF-1.7\n....")) && !isPdf(new TextEncoder().encode("MZ......binary")) && MAX_LOGO_BYTES === 2 * 1024 * 1024);

  // Anonim paylaşım + profil
  const au = { id: "u1", name: "Ayşe Yılmaz Demir", avatarKey: "k.png", avatarStyle: "bayan" };
  const an = publicAuthor(au, true);
  ok("Anonim: ad/foto/id/stil sızmıyor", an.anon && an.name === ANON_NAME && an.avatarKey === null && an.id === null && an.style === "notr" && !JSON.stringify(an).includes("Ayşe"));
  const pn = publicAuthor(au, false); const pnull = publicAuthor(au, null);
  ok("Anonim değil: maskeli ad + foto + profil bağlantısı", pn.name === "Ayşe Y. D." && pn.avatarKey === "k.png" && pn.id === "u1" && pn.style === "bayan" && !pnull.anon);
  ok("Yönetici yazarın profil bağlantısı yok", publicAuthor({ ...au, role: "ADMIN" }, false).id === null);
  ok("Geçersiz avatar stili nötre düşer", publicAuthor({ name: "A B", avatarStyle: "<script>" }, false).style === "notr");
  const bio = sanitizeBio("<b>Merhaba</b> <script>alert(1)</script>\u0000 beni 0532 123 45 67 veya ali@ornek.com ile ara\n\n\n\nTC 12345678950");
  ok("Bio: HTML/kontrol karakteri atılır, kişisel veri maskelenir", !/[<>\u0000]/.test(bio) && !/0532 123|ali@ornek|12345678950/.test(bio) && !/\n{3}/.test(bio), bio);
  ok("Bio: en çok 500 karakter", sanitizeBio("a".repeat(900)).length === 500);

  // Telefon (isteğe bağlı) + duyuru metni
  ok("Telefon: 0532 123 45 67 → +905321234567", normalizeTrMobile("0532 123 45 67") === "+905321234567");
  ok("Telefon: +90 (532) 123-45-67", normalizeTrMobile("+90 (532) 123-45-67") === "+905321234567");
  ok("Telefon: 905321234567 / 5321234567 / 00905321234567", ["905321234567", "5321234567", "00905321234567"].every((x) => normalizeTrMobile(x) === "+905321234567"));
  ok("Telefon: sabit hat / kısa / harf / yabancı reddedilir", ["0212 123 45 67", "0532 123 45", "05321234abc", "+1 532 123 4567"].every((x) => normalizeTrMobile(x) === null));
  ok("Telefon: boş → null", normalizeTrMobile("  ") === null);
  ok("Telefon biçimi", formatTrMobile("+905321234567") === "+90 532 123 45 67");
  ok("Duyuru: HTML temizlenir, satırlar korunur", sanitizePlain("<script>alert(1)</script>Merhaba<b>!</b>\r\n\r\n\r\n\r\nYeni satır", 100) === "alert(1)Merhaba!\n\nYeni satır");
  ok("Duyuru: uzunluk sınırı", sanitizePlain("a".repeat(500), 120).length === 120);

  // Bana da oldu bildirim kararı (ilk oy hemen, sonra 6 saat veya eşik)
  ok("Bana da oldu: ilk oy bildirilir", shouldNotifyMeToo({ count: 1, notifiedCount: 0, notifiedAt: null }));
  ok("Bana da oldu: 6 saat dolmadan ikinci oy bildirilmez", !shouldNotifyMeToo({ count: 2, notifiedCount: 1, notifiedAt: new Date(1_000), now: 1_000 + 60_000 }));
  ok("Bana da oldu: 5. oy eşiğinde bildirilir", shouldNotifyMeToo({ count: 5, notifiedCount: 1, notifiedAt: new Date(1_000), now: 1_000 + 60_000 }));
  ok("Bana da oldu: 6 saat sonra toplu bildirilir", shouldNotifyMeToo({ count: 3, notifiedCount: 1, notifiedAt: new Date(1_000), now: 1_000 + 6 * 3600_000 + 1 }));
  ok("Bana da oldu: geri alınan oy bildirim tetiklemez", !shouldNotifyMeToo({ count: 1, notifiedCount: 1, notifiedAt: new Date() }));
  ok("Bana da oldu: metin toplamı içerir, kimlik yok", /Toplam 4/.test(meTooNotifyText("Başlık", 4, 3).body) && !/e-posta|@|id/.test(meTooNotifyText("Başlık", 4, 3).body));

  // Mavi tik (Doğrulanmış üye)
  const NOW = Date.UTC(2026, 11, 4, 12, 0, 0), D = 86400000;
  ok("Mavi tik: gelecekteki bitiş aktif", isVerified(new Date(NOW + 1000), NOW));
  ok("Mavi tik: geçmiş / null / bozuk tarih aktif değil", !isVerified(new Date(NOW - 1), NOW) && !isVerified(null, NOW) && !isVerified("saçma", NOW));
  ok("Mavi tik: ISO metin de çalışır", isVerified(new Date(NOW + D).toISOString(), NOW));
  ok("Mavi tik: aktif değilken onay = şimdi + 30 gün", extendVerified(null, BLUETICK_DAYS, NOW).getTime() === NOW + 30 * D && extendVerified(new Date(NOW - D), 30, NOW).getTime() === NOW + 30 * D);
  ok("Mavi tik: aktifken onay mevcut bitişe eklenir", extendVerified(new Date(NOW + 10 * D), 30, NOW).getTime() === NOW + 40 * D);
  ok("Mavi tik: 3 gün kala hatırlatma, bir kez", shouldRemindExpiry(new Date(NOW + 2 * D), null, NOW) && !shouldRemindExpiry(new Date(NOW + 2 * D), new Date(NOW + 2 * D), NOW));
  ok("Mavi tik: 3 günden fazla / bitmiş ise hatırlatma yok", !shouldRemindExpiry(new Date(NOW + 5 * D), null, NOW) && !shouldRemindExpiry(new Date(NOW - D), null, NOW));
  ok("Mavi tik: uzatılınca (yeni bitiş) yeniden hatırlatılabilir", shouldRemindExpiry(new Date(NOW + 2.5 * D), new Date(NOW - 20 * D), NOW));
  ok("Sipariş no: temizlenir ve büyütülür", normalizeOrderNo(" ab-1234 5 ") === "AB-12345" && normalizeOrderNo("#98765432") === "98765432");
  ok("Sipariş no: kısa / geçersiz reddedilir", normalizeOrderNo("12") === null && normalizeOrderNo("<script>") === null && normalizeOrderNo("") === null);
  ok("Shopier URL: https + shopier.com kabul", validShopierUrl("https://www.shopier.com/ShowProductNew/products.php?id=1") !== null && validShopierUrl("https://shopier.com/abc") !== null);
  ok("Shopier URL: http / başka alan adı / benzeri reddedilir", ["http://www.shopier.com/x", "https://evilshopier.com/x", "https://shopier.com.evil.com/x", "javascript:alert(1)", "abc"].every((x) => validShopierUrl(x) === null));
  const vu = { id: "u1", name: "Ali Veli", verifiedUntil: new Date(Date.now() + D) };
  ok("Mavi tik: herkese açık yazarda tik var", publicAuthor(vu, false).verified === true);
  ok("Mavi tik: ANONİMDE ne ad ne tik", (() => { const a = publicAuthor(vu, true); return a.verified === false && a.name === ANON_NAME && a.id === null; })());
  ok("Mavi tik: süresi dolmuş üyede tik yok", publicAuthor({ ...vu, verifiedUntil: new Date(Date.now() - 1000) }, false).verified === false);
  ok("Mavi tik: yönetici hesabında tik yok", publicAuthor({ ...vu, role: "ADMIN" }, false).verified === false);

  // Mavi tik avantajları
  ok("Fiyat: varsayılan 99", DEFAULT_PRICE_TL === 99);
  ok("Fiyat: '129', '129 TL', '₺149' kabul", parsePriceTl("129") === 129 && parsePriceTl(" 129 TL ") === 129 && parsePriceTl("149₺") === 149);
  ok("Fiyat: 0 / negatif / ondalık / harf / çok büyük reddedilir", ["0", "-5", "9.5", "abc", "", "1000000"].every((x) => parsePriceTl(x) === null));
  const dec15 = Date.UTC(2026, 11, 15, 10, 0, 0);
  ok("Ay başı: İstanbul saatiyle 1 Aralık 00:00 (= 30 Kasım 21:00 UTC)", monthStartTR(dec15).toISOString() === "2026-11-30T21:00:00.000Z");
  ok("Ay başı: 30 Kasım 22:00 UTC zaten İstanbul'da Aralık", monthStartTR(Date.UTC(2026, 10, 30, 22, 0, 0)).toISOString() === "2026-11-30T21:00:00.000Z");
  ok("Sonraki ay başı: 1 Ocak 00:00 İstanbul", nextMonthStartTR(dec15).toISOString() === "2026-12-31T21:00:00.000Z");
  ok("Öne çıkarma: hiç kullanılmadıysa hak var", canFeatureThisMonth(null, dec15));
  ok("Öne çıkarma: bu ay kullanıldıysa hak yok, geçen ay kullanıldıysa var", !canFeatureThisMonth(new Date(Date.UTC(2026, 11, 2)), dec15) && canFeatureThisMonth(new Date(Date.UTC(2026, 10, 20)), dec15));
  ok("Hatırlatma kotası: 3'ten kalan", remindersLeft(0) === 3 && remindersLeft(2) === 1 && remindersLeft(3) === 0 && remindersLeft(9) === 0);
  ok("Halka rengi: yalnızca ön tanımlılar", isRingColor("mavi") && !isRingColor("red") && !isRingColor("__proto__") && !isRingColor("constructor") && !isRingColor(null));
  ok("Fotoğraf sınırı: normal 5, doğrulanmış 10", photoLimit(false) === MAX_PHOTOS && photoLimit(true) === MAX_PHOTOS_VERIFIED && MAX_PHOTOS === 5 && MAX_PHOTOS_VERIFIED === 10);
  const bs = { verified: true, complaints: 5, resolved: 0, comments: 2, meToo: 12, memberDays: 10 };
  ok("Rozetler: kazanılanlar doğru", earnedBadges(bs).map((b) => b.id).join() === "ilk,bes,ses");
  ok("Vitrin: yalnızca kazanılmış, tekrarsız, en çok 3, sıra korunur", parseShowcase("ses,cozum,ilk,ilk,bes,kidemli", bs).map((b) => b.id).join() === "ses,ilk,bes" && SHOWCASE_MAX === 3);
  ok("Vitrin: bozuk/boş girdi güvenli", parseShowcase("", bs).length === 0 && parseShowcase(null, bs).length === 0 && parseShowcase("<script>", bs).length === 0);

  // Dikkat listesi normalizasyonu / maskeleme
  ok("Dikkat tel: farklı yazımlar aynı değere", ["0532 123 45 67", "+90 (532) 123-45-67", "905321234567", "5321234567", "0090 532 1234567"].every((x) => normalizePhone(x) === "+905321234567"));
  ok("Dikkat tel: sabit hat ve 444 kabul, harf/kısa red", normalizePhone("0212 555 11 22") === "+902125551122" && normalizePhone("444 1 444") === "4441444" && normalizePhone("0532abc") === null && normalizePhone("12345") === null);
  ok("Dikkat tel: yabancı numara", normalizePhone("+44 20 7946 0958") === "+442079460958");
  const IB = "TR330006100519786457841326";
  ok("Dikkat IBAN: geçerli (mod-97), boşluklu/küçük harf", normalizeIban("tr33 0006 1005 1978 6457 8413 26") === IB);
  ok("Dikkat IBAN: kontrol hanesi yanlış / kısa reddedilir", normalizeIban("TR330006100519786457841327") === null && normalizeIban("TR3300061005") === null);
  ok("Dikkat site: www/https/yol atılır", normalizeWebsite("https://www.Sahte-Magaza.com/urun?id=1") === "sahte-magaza.com" && normalizeWebsite("sahte-magaza.com") === "sahte-magaza.com");
  ok("Dikkat site: sosyal ağ alan adı site olarak kabul edilmez", normalizeWebsite("instagram.com/abc") === null && normalizeWebsite("deneme") === null);
  ok("Dikkat sosyal: bağlantı ve @ad", normalizeSocial("https://www.instagram.com/Sahte.Hesap/") === "instagram:sahte.hesap" && normalizeSocial("@Sahte.Hesap", "instagram") === "instagram:sahte.hesap" && normalizeSocial("https://facebook.com/profile.php?id=1234") === "facebook:id1234");
  ok("Dikkat sosyal: platformsuz @ad / bilinmeyen site reddedilir", normalizeSocial("@abc") === null && normalizeSocial("https://ornek.com/abc") === null);
  ok("Dikkat arama: türü tahmin eder", classifyQuery(IB)?.kind === "IBAN" && classifyQuery("0532 123 45 67")?.kind === "PHONE" && classifyQuery("t.me/sahte")?.kind === "SOCIAL" && classifyQuery("sahte.com")?.kind === "WEBSITE" && classifyQuery("@sahte")?.kind === "HANDLE" && classifyQuery("merhaba dünya") === null);
  ok("Dikkat maske: telefon kısmen gizli", maskScam("PHONE", "+905321234567") === "+90 532 *** ** 67" && !maskScam("PHONE", "+905321234567").includes("1234"));
  ok("Dikkat maske: IBAN ilk 4 + son 4", maskScam("IBAN", IB) === "TR33 **** **** **** **** 1326");
  ok("Dikkat tam gösterim", displayScam("PHONE", "+905321234567") === "+90 532 123 45 67" && displayScam("SOCIAL", "instagram:abc") === "instagram: @abc");
  ok("Dikkat şikayet bağlantıları: en çok 3, tekrarsız", parseComplaintRefs("https://x.com/sikayet/abc123456 https://x.com/sikayet/abc123456, def7890123 /sikayet/ghi4567890 jkl1234567").join() === "abc123456,def7890123,ghi4567890");

  // Paylaşım + OG görseli
  ok("Paylaşım durumu: çözüldü > firma cevabı > bekleniyor", complaintShareStatus(true, true).label === "Çözüldü" && complaintShareStatus(false, true).label === "Firma Yanıtladı" && complaintShareStatus(false, false).label === "Takipte");
  ok("Paylaşım metni isimsiz: firma + durum + başlık", complaintShareText("Başlık", "Firma A", "Çözüldü") === "Firma A şikayeti (Çözüldü): Başlık");
  {
    const [big] = await loadFaces();
    const lines = wrap(big, "İnternetim üç haftadır kesik defalarca aradım ama çözüm üretilmedi ücret iadesi de yapılmıyor çağrı merkezi oyalıyor", 1080, 2);
    ok("OG metin kaydırma: en çok 2 satır, taşan '…' ile biter, genişlik sınırda", lines.length === 2 && lines[1].endsWith("…") && lines.every((l) => measure(big, l) <= 1080));
    ok("OG yazı tipi Türkçe harfleri içerir", [..."ÇĞİÖŞÜçğıöşü₺"].every((ch) => big.glyphs.has(ch.codePointAt(0)!)));
  }

  // Firma karnesi
  ok("Karne: 5'ten az şikayette not yok", computeScorecard({ total: 4, answered: 4, resolved: 4, avgFirstResponseHours: 1, rated: 4, avgRating: 5 }).grade === null);
  {
    const k = computeScorecard({ total: 6, answered: 4, resolved: 3, avgFirstResponseHours: 23, rated: 3, avgRating: 13 / 3 });
    ok("Karne: ağırlıklı puan (67·35 + 50·30 + 100·20 + 83,3·15) = 71 → B, 3,5 yıldız", k.score === 71 && k.grade === "B" && k.stars === 3.5 && k.responseRate === 67 && k.resolutionRate === 50, JSON.stringify(k));
    const k2 = computeScorecard({ total: 6, answered: 4, resolved: 3, avgFirstResponseHours: 23, rated: 2, avgRating: 5 });
    ok("Karne: 3'ten az puanda memnuniyet nota katılmaz ama gösterilir", k2.score === Math.round((67 * 35 + 50 * 30 + 100 * 20) / 85) && k2.showSatisfaction);
    const k3 = computeScorecard({ total: 5, answered: 0, resolved: 0, avgFirstResponseHours: null, rated: 0, avgRating: null });
    ok("Karne: hiç cevap yoksa 0 → E, memnuniyet gizli", k3.score === 0 && k3.grade === "E" && !k3.showSatisfaction);
  }
  ok("Karne hız puanı: ≤24 saat 100, ≥14 gün 0, arası azalan", speedScore(5) === 100 && speedScore(336) === 0 && speedScore(72) > speedScore(150) && speedScore(72) < 100);
  ok("Karne not eşikleri", gradeOf(85) === "A" && gradeOf(84) === "B" && gradeOf(55) === "C" && gradeOf(40) === "D" && gradeOf(39) === "E");
  ok("Süre biçimi", formatHours(0.5) === "30 dakika" && formatHours(5) === "5 saat" && formatHours(72) === "3 gün" && formatHours(84) === "3,5 gün");

  // ISO hafta (Türkiye saati)
  ok("ISO hafta: 4 Aralık 2026 → 2026-49", weekSlug(isoWeekOf(new Date("2026-12-04T12:00:00Z"))) === "2026-49");
  ok("ISO hafta sınırı TR saatine göre: Pazar 23:59 TR = 49, Pazartesi 00:00 TR = 50", weekSlug(isoWeekOf(new Date("2026-12-06T20:59:00Z"))) === "2026-49" && weekSlug(isoWeekOf(new Date("2026-12-06T21:00:00Z"))) === "2026-50");
  ok("ISO hafta aralığı: Pzt 00:00 TR (UTC 21:00 önceki gün)", weekRange({ year: 2026, week: 49 }).start.toISOString() === "2026-11-29T21:00:00.000Z" && weekRange({ year: 2026, week: 49 }).end.toISOString() === "2026-12-06T21:00:00.000Z");
  ok("ISO hafta: yıl dönümü (1 Ocak 2027 → 2026-53; 2026'da 53 hafta, 2025'te 52)", weekSlug(isoWeekOf(new Date("2027-01-01T09:00:00Z"))) === "2026-53" && weeksInYear(2026) === 53 && weeksInYear(2025) === 52);
  ok("ISO hafta slug doğrulama", parseWeekSlug("2026-49")?.week === 49 && parseWeekSlug("2026-53") !== null && parseWeekSlug("2025-53") === null && parseWeekSlug("2026-0") === null && parseWeekSlug("abc") === null);
  ok("ISO hafta etiketi", weekLabel({ year: 2026, week: 49 }) === "30 Kasım – 6 Aralık 2026" && weekLabel({ year: 2026, week: 53 }) === "28 Aralık 2026 – 3 Ocak 2027" && weekLabel({ year: 2026, week: 50 }) === "7 – 13 Aralık 2026");
  ok("ISO hafta ileri/geri", weekSlug(addWeeks({ year: 2026, week: 53 }, 1)) === "2027-01" && weekSlug(addWeeks({ year: 2027, week: 1 }, -1)) === "2026-53" && weekSlug(weekOfLocalDay("2026-11-30")) === "2026-49");

  // Premium firma
  ok("Premium varsayılan fiyat 499 TL", DEFAULT_FIRM_PRICE_TL === 499);
  ok("Premium süre: aktifken üstüne +30 gün, bitmişse bugünden", (() => { const now = Date.UTC(2026, 11, 4); const a = extendPremium(new Date(now + 5 * 86400000), 30, now); const b = extendPremium(new Date(now - 86400000), 30, now); return a.getTime() === now + 35 * 86400000 && b.getTime() === now + 30 * 86400000 && isPremium(a, now) && !isPremium(new Date(now - 1), now); })());
  ok("Şablon doğrulama", "error" in cleanTemplate("a", "metin metin") && "error" in cleanTemplate("Başlık", "kısa") && !("error" in cleanTemplate("  Kargo   gecikmesi ", "Merhaba {musteri}, ilgileniyoruz.")) && (cleanTemplate("  Kargo   gecikmesi ", "Merhaba {musteri}") as { title: string }).title === "Kargo gecikmesi");
  ok("Şablon yer tutucuları (şikayetçi adı kullanılmaz)", fillTemplate("{Musteri}, {firma} olarak üzgünüz.", "Örnek AŞ") === "Değerli müşterimiz, Örnek AŞ olarak üzgünüz.");


  // Firma paketleri
  {
    const d = resolvePlans({});
    ok("Paketler: 3 paket, varsayılan 299/499/1499", d.length === 3 && d.map((p) => p.priceMonthly).join() === "299,499,1499");
    ok("Paketler: yıllık = 10 × aylık", d.every((p) => p.priceYearly === p.priceMonthly * 10));
    ok("Paketler: yıllık tasarruf = 2 aylık", d.every((p) => yearlySaving(p) === p.priceMonthly * 2));
    ok("Paketler: ortadaki (Profesyonel) en popüler", d[1].popular && !d[0].popular && !d[2].popular);
    ok("Paketler: Shopier bağlantısı yoksa null (Yakında)", d.every((p) => p.urlMonthly === null && p.urlYearly === null));
    const c = resolvePlans({ [planKey("STANDART", "priceM")]: "350", [planKey("STANDART", "urlY")]: "https://www.shopier.com/x", [planKey("KURUMSAL", "urlM")]: "https://evil.example/x", [planKey("KURUMSAL", "name")]: "Elit" });
    ok("Paketler: ayar fiyatı + yıllık otomatik 10×", c[0].priceMonthly === 350 && c[0].priceYearly === 3500);
    ok("Paketler: yalnızca shopier.com bağlantısı kabul", c[0].urlYearly === "https://www.shopier.com/x" && c[2].urlMonthly === null);
    ok("Paketler: ad ayarı", c[2].name === "Elit");
    const l = resolvePlans({ firmPremiumPrice: "650", firmShopierUrl: "https://www.shopier.com/eski" });
    ok("Paketler: eski Premium firma ayarları Profesyonel aylık olur", l[1].priceMonthly === 650 && l[1].urlMonthly === "https://www.shopier.com/eski" && l[0].priceMonthly === 299);
    const now = Date.now(), fut = new Date(now + 10 * 86400000), past = new Date(now - 1000);
    ok("Paket: süresi geçmişse aktif değil", activeTier({ premiumUntil: past, planTier: "KURUMSAL" }) === null);
    ok("Paket: eski premium (planTier NULL) = Profesyonel", activeTier({ premiumUntil: fut, planTier: null }) === "PROFESYONEL");
    ok("Paket: planTier okunur", activeTier({ premiumUntil: fut, planTier: "STANDART" }) === "STANDART" && activeTier({ premiumUntil: fut, planTier: "KURUMSAL" }) === "KURUMSAL");
    ok("Paket: hasTier sıralaması", hasTier({ premiumUntil: fut, planTier: "KURUMSAL" }, "PROFESYONEL") && !hasTier({ premiumUntil: fut, planTier: "STANDART" }, "PROFESYONEL") && !hasTier({ premiumUntil: null }, "STANDART"));
    ok("Paket: parseTier/parsePeriod", parseTier("profesyonel") === "PROFESYONEL" && parseTier("x") === null && parsePeriod("yillik") === "YEARLY" && parsePeriod("MONTHLY") === "MONTHLY" && parsePeriod("x") === null);
    ok("Paket: 3 gün kala yenileme uyarısı, 4 günde yok", renewalDue(new Date(now + 2.5 * 86400000)) && !renewalDue(new Date(now + 4 * 86400000)) && !renewalDue(new Date(now - 1000)));
    ok("Paketler: yalnızca Kurumsal'da 'yakında' özellik var ve işaretli", TIER_PERKS.KURUMSAL.some((p) => p.soon) && !TIER_PERKS.STANDART.some((p) => p.soon) && DEFAULT_MONTHLY_TL.KURUMSAL === 1499);
    ok("Paketler: hiçbir özellik şikayet silme/gizleme vaat etmiyor", !Object.values(TIER_PERKS).flat().some((p) => /sil|gizle|kaldır/i.test(p.text + (p.hint ?? ""))));
    const pm = previousMonthTR(Date.UTC(2026, 11, 4, 6)); // 4 Aralık 2026
    ok("Aylık özet: önceki ay = Kasım 2026", pm.key === "2026-11" && pm.label === "Kasım 2026" && pm.start.toISOString() === "2026-10-31T21:00:00.000Z" && pm.end.toISOString() === "2026-11-30T21:00:00.000Z");
    ok("Aylık özet: Ocak'ta önceki ay Aralık", previousMonthTR(Date.UTC(2027, 0, 2, 6)).key === "2026-12");
  }

  console.log(fail ? `\n${fail} test başarısız` : "\nTüm birim testleri başarılı");
  process.exit(fail ? 1 : 0);
}
main();

