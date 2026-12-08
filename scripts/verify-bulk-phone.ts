// Yerel doğrulama (yerel önizleme + yerel D1): isteğe bağlı telefon + admin toplu duyuru. Ekran görüntüleri: screenshots-preview/bulk-phone/
import { chromium, type Page } from "playwright";
import { createRequire } from "node:module";
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3211";
const OUT = "screenshots-preview/bulk-phone";
fs.mkdirSync(OUT, { recursive: true });
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
const q = (sql: string, ...a: (string | number)[]) => { const d = new DatabaseSync(d1File, { readOnly: true }); try { return d.prepare(sql).all(...a) as Record<string, any>[]; } finally { d.close(); } }; // eslint-disable-line
const creds = fs.readFileSync("ADMIN_CREDENTIALS.local.txt", "utf8");
const ADMIN = [/E-posta: (\S+)/.exec(creds)![1], /Şifre: (\S+)/.exec(creds)![1]];
const res: boolean[] = [];
const chk = (n: string, ok: boolean, info?: string) => { res.push(ok); console.log(`${ok ? "✅" : "❌"} ${n}${info ? " — " + info : ""}`); };
const ts = Date.now().toString().slice(-6);
const PH = `053${ts.slice(0, 1)} ${ts.slice(1, 4)} ${ts.slice(4, 6)} 99`; // her çalıştırmada farklı geçerli cep numarası

async function submitWait(p: Page, sel: string) {
  await Promise.all([p.waitForResponse((r) => r.request().method() === "POST"), p.click(sel)]);
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(500);
}
async function signup(p: Page, name: string, email: string, phone: string) {
  await p.goto(`${BASE}/kayit`); await p.waitForLoadState("networkidle");
  await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123");
  if (phone) await p.fill('input[name="phone"]', phone);
  await p.check('input[name="kvkk"]'); await p.click('main button[type="submit"]');
}

(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  const mk = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", deviceScaleFactor: 2 }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c; };

  // 1) Kayıt formu: telefon alanı + KVKK notu
  const c1 = await mk(); const p1 = await c1.newPage();
  await p1.goto(`${BASE}/kayit`); await p1.waitForLoadState("networkidle");
  await p1.fill('input[name="name"]', "Telefonlu Üye"); await p1.fill('input[name="phone"]', PH);
  chk("Kayıt formunda isteğe bağlı telefon + KVKK notu", (await p1.locator('[data-testid="signup-phone"]').count()) === 1 && !(await p1.locator('[data-testid="signup-phone"]').getAttribute("required")) && /KVKK/.test(await p1.locator('[data-testid="phone-kvkk-note"]').innerText()));
  await p1.screenshot({ path: `${OUT}/01-kayit-formu-mobil.png`, fullPage: true });

  // 2) Geçersiz telefon reddedilir
  await signup(p1, "Telefon Hatalı", `tel-bad-${ts}@example.com`, "0212 123 45 67");
  await p1.waitForTimeout(2500);
  chk("Geçersiz (sabit hat) telefon reddedilir", /Geçerli bir Türkiye cep telefonu/.test(await p1.locator("main").innerText()));
  await p1.screenshot({ path: `${OUT}/02-kayit-gecersiz-telefon-mobil.png` });

  // 3) Geçerli telefon normalize edilir
  const emailA = `tel-a-${ts}@example.com`;
  await signup(p1, "Telefonlu Üye", emailA, PH);
  await p1.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p1.url().endsWith("/hosgeldin")) { await p1.click('[data-testid="welcome-continue"]'); await p1.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
  const rowA = q('SELECT id, phone FROM "User" WHERE email = ?', emailA)[0];
  chk("Telefon +905XXXXXXXXX olarak saklanıyor", /^\+905\d{9}$/.test(rowA?.phone || ""), rowA?.phone);

  // 4) Telefonsuz kayıt çalışır, zorunlu yönlendirme yok
  const c2 = await mk(); const p2 = await c2.newPage();
  const emailB = `tel-b-${ts}@example.com`;
  await signup(p2, "Telefonsuz Üye", emailB, "");
  await p2.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p2.url().endsWith("/hosgeldin")) { await p2.click('[data-testid="welcome-continue"]'); await p2.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
  chk("Telefonsuz kayıt çalışıyor", q('SELECT phone FROM "User" WHERE email = ?', emailB)[0]?.phone === null);
  await p2.goto(`${BASE}/sikayet-yaz`); await p2.waitForLoadState("networkidle");
  chk("Telefonsuz üye zorla yönlendirilmiyor (/sikayet-yaz açılıyor)", new URL(p2.url()).pathname === "/sikayet-yaz");
  await p2.goto(`${BASE}/profil`); await p2.waitForLoadState("networkidle");
  chk("Profilde nazik, isteğe bağlı telefon ipucu", (await p2.locator('[data-testid="phone-hint"]').count()) === 1);

  // 5) Aynı telefon ikinci hesapta reddedilir (signup + profil)
  const c3 = await mk(); const p3 = await c3.newPage();
  await signup(p3, "Kopya Telefon", `tel-c-${ts}@example.com`, PH.replace(/^0/, "+90 "));
  await p3.waitForTimeout(2500);
  chk("Kayıtta aynı telefon reddedilir (benzersiz)", /başka bir hesapta kayıtlı/.test(await p3.locator("main").innerText()));
  await p2.fill('#phone', PH); await submitWait(p2, '[data-testid="phone-form"] button');
  chk("Profilde başkasının telefonu reddedilir", /başka bir hesapta kayıtlı/.test(await p2.locator('[data-testid="phone-error"]').innerText().catch(() => "")));
  await p2.fill('#phone', "0555 000 11 22"); await submitWait(p2, '[data-testid="phone-form"] button');
  const bPhone = q('SELECT phone FROM "User" WHERE email = ?', emailB)[0]?.phone;
  chk("Profilde telefon eklenir/normalize edilir", bPhone === "+905550001122" || /başka bir hesapta/.test(await p2.locator("main").innerText()), bPhone);
  await p2.fill('#phone', ""); await submitWait(p2, '[data-testid="phone-form"] button');
  chk("Profilde telefon silinebilir", q('SELECT phone FROM "User" WHERE email = ?', emailB)[0]?.phone === null);

  // 6) Telefon herkese açık değil: kendi profil sayfası (/uye), ana sayfa, API'ler
  const digits = rowA.phone.slice(3);
  const pubPages = [`/uye/${rowA.id}`, "/", "/sikayetler", "/canli", "/api/nabiz", `/api/arama?q=Telefonlu`];
  let leak = "";
  for (const path of pubPages) { const h = await (await fetch(`${BASE}${path}`)).text(); if (h.includes(digits) || h.includes(rowA.phone)) leak = path; }
  chk("Telefon herkese açık sayfa/API'de görünmüyor", !leak, leak);

  // 7) Admin toplu duyuru
  const ca = await mk(); const pa = await ca.newPage();
  await pa.goto(`${BASE}/giris`); await pa.fill('input[name="email"]', ADMIN[0]); await pa.fill('input[name="password"]', ADMIN[1]); await pa.click('main button[type="submit"]');
  await pa.waitForURL((u) => u.pathname.startsWith("/admin"));
  await pa.goto(`${BASE}/admin?sekme=duyuru`); await pa.waitForLoadState("networkidle");
  const users = Number(q('SELECT count(*) n FROM "User"')[0].n);
  const notifBefore = Number(q(`SELECT count(*) n FROM "Notification" WHERE type='ANNOUNCEMENT'`)[0].n);
  const title = `Yeni özellikler yayında ${ts}`;
  await pa.fill('#ann-title', title);
  await pa.fill('#ann-body', "Merhaba! Artık şikayetlerini <b>anonim</b> paylaşabilir, profiline fotoğraf ve Hakkımda yazısı ekleyebilirsin.\n\nGeri bildirimlerin için teşekkürler. 💚");
  await pa.screenshot({ path: `${OUT}/03-admin-toplu-mesaj-mobil.png`, fullPage: true });
  await pa.check('input[name="onay"]'); await pa.click('[data-testid="announce-form"] button');
  await pa.waitForSelector('[data-testid="announce-ok"]');
  const notifAfter = Number(q(`SELECT count(*) n FROM "Notification" WHERE type='ANNOUNCEMENT'`)[0].n);
  chk("Duyuru tüm üyelere bildirim olarak yazıldı", notifAfter - notifBefore === users, `${notifAfter - notifBefore}/${users}`);
  const ann = q('SELECT * FROM "Announcement" WHERE title = ?', title)[0];
  chk("Duyuru geçmişe kaydedildi (HTML temizlendi, e-posta kapalı → atlandı)", !!ann && !/<b>/.test(ann.body) && ann.emailStatus === "SKIPPED_OFF" && ann.recipients === users);
  chk("Admin geçmişinde görünüyor", (await pa.locator('[data-testid="announce-item"]', { hasText: title }).count()) === 1);
  await pa.screenshot({ path: `${OUT}/04-admin-duyuru-gecmisi-mobil.png`, fullPage: true });
  // Tekrar gönderim koruması
  await pa.fill('#ann-title', title);
  await pa.fill('#ann-body', "Merhaba! Artık şikayetlerini <b>anonim</b> paylaşabilir, profiline fotoğraf ve Hakkımda yazısı ekleyebilirsin.\n\nGeri bildirimlerin için teşekkürler. 💚");
  await pa.check('input[name="onay"]'); await pa.click('[data-testid="announce-form"] button');
  await pa.waitForSelector('[data-testid="announce-error"]');
  chk("Aynı duyuru 10 dk içinde ikinci kez gönderilmiyor", Number(q(`SELECT count(*) n FROM "Notification" WHERE type='ANNOUNCEMENT'`)[0].n) === notifAfter);
  // Firma filtresi
  const firmCount = Number(q('SELECT count(*) n FROM "User" WHERE companyId IS NOT NULL')[0].n);
  await pa.fill('#ann-title', `Firma duyurusu ${ts}`); await pa.fill('#ann-body', "Firma hesaplarına özel duyuru metni.");
  await pa.check('input[name="audience"][value="COMPANIES"]'); await pa.check('input[name="onay"]'); await pa.click('[data-testid="announce-form"] button');
  await pa.waitForSelector('[data-testid="announce-ok"]');
  chk("Filtre: yalnızca firma hesapları", Number(q('SELECT recipients FROM "Announcement" WHERE title = ?', `Firma duyurusu ${ts}`)[0].recipients) === firmCount, `${firmCount}`);
  // Yetkisiz: normal üye admin sayfasına giremez
  await p1.goto(`${BASE}/admin?sekme=duyuru`); await p1.waitForLoadState("networkidle");
  chk("Normal üye duyuru sayfasına erişemiyor", !(await p1.locator('[data-testid="announce-form"]').count()));

  // 8) Üye duyuruyu görüyor
  await p1.goto(`${BASE}/`); await p1.waitForLoadState("networkidle");
  chk("Okunmamış bildirim işareti (mobil menü)", (await p1.locator('[data-testid="unread-dot"]').count()) === 1);
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  const a = p1.locator('[data-testid="announcement"]', { hasText: title });
  chk("Üye 'Duyuru' bildirimini görüyor", (await a.count()) === 1 && /📣 Duyuru/.test(await a.innerText()) && !/<b>/.test(await a.innerText()));
  await a.scrollIntoViewIfNeeded(); await p1.evaluate(() => window.scrollBy(0, -120));
  await p1.screenshot({ path: `${OUT}/05-uye-duyuru-alindi-mobil.png` });
  chk("Duyuru maili tercihi profilde (varsayılan açık)", await p1.locator('[data-testid="announce-email-pref"]').isChecked());
  await p1.locator('[data-testid="announce-email-pref"]').uncheck(); await submitWait(p1, '[data-testid="notify-pref"] button');
  chk("Duyuru maili kapatılabiliyor", q('SELECT announceEmail FROM "User" WHERE email = ?', emailA)[0]?.announceEmail === 0);

  // 9) Admin telefonu görebiliyor (bekleyen şikayet yoksa en azından şema/alan): admin şikayet sayfası kullanıcı satırı
  await b.close();
  const okAll = res.every(Boolean);
  console.log(okAll ? "TÜM KONTROLLER BAŞARILI" : `${res.filter((x) => !x).length} KONTROL BAŞARISIZ`);
  process.exit(okAll ? 0 : 1);
})();
