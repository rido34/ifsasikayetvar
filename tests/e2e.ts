// Uçtan uca test: kayıt → şikayet → admin onayı → yayın → firma sahiplenme → firma cevabı → çözüldü.
// Çalıştırma: dev sunucusu açıkken `npm run test:e2e`
import { chromium, type Page, type Browser } from "playwright";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.APP_URL || "http://localhost:3210";
const SHOTS = path.join(process.cwd(), "screenshots-preview");

// Yerel D1 (miniflare) SQLite dosyası: doğrulamalar salt okunur sorgularla yapılır.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const STATE = process.env.E2E_STATE || ".wrangler/state"; // yerel D1/R2 durum klasörü (wrangler --persist-to)
const D1_DIR = `${STATE}/v3/d1/miniflare-D1DatabaseObject/`;
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
function one<T = Record<string, any>>(sql: string, ...args: (string | number)[]): T | undefined { // eslint-disable-line @typescript-eslint/no-explicit-any
  const d = new DatabaseSync(d1File, { readOnly: true });
  try { return d.prepare(sql).get(...args) as T | undefined; } finally { d.close(); }
}
const run = (sql: string) => execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--persist-to", STATE, "--command", sql], { stdio: "pipe" });
const results: [string, boolean, string?][] = [];
const consoleErrors: string[] = [];
const ts = Date.now().toString().slice(-6);

function check(name: string, ok: boolean, info?: string) {
  results.push([name, ok, info]);
  console.log(`${ok ? "✅" : "❌"} ${name}${info ? " — " + info : ""}`);
}
async function step(name: string, fn: () => Promise<void>) {
  try { await fn(); } catch (e) { check(name, false, (e as Error).message.split("\n")[0]); }
}

async function newPage(b: Browser, mobile = false) {
  const ctx = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, locale: "tr-TR" } : { viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
  await ctx.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${p.url()} :: ${m.text().slice(-1500)}`); });
  p.on("pageerror", (e) => consoleErrors.push(`${p.url()} :: ${e.message}`));
  return p;
}

// Turnstile açıksa (yerel testte Cloudflare test anahtarları) jeton gelene kadar bekle
async function captcha(p: Page) {
  if (await p.locator('input[name="cf-turnstile-response"]').count())
    await p.waitForFunction(() => !!(document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement)?.value, null, { timeout: 30000 });
}

// MAIL_PROVIDER=log ile sunucu e-posta metnini konsola yazar; MAIL_LOG o konsol günlüğünün dosyasıdır.
async function mailLink(to: string, pathFragment: string): Promise<string> {
  const f = process.env.MAIL_LOG!;
  for (let i = 0; i < 60; i++) {
    const txt = fs.readFileSync(f, "utf8");
    const blocks = txt.split("[mail-log] ").filter((b) => b.startsWith(`to=${to} `));
    const last = blocks[blocks.length - 1];
    const m = last && new RegExp(`https?://[^\\s]*${pathFragment}[^\\s]*`).exec(last);
    if (m) return m[0];
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`E-postada ${pathFragment} linki bulunamadı (${to})`);
}

async function signup(p: Page, name: string, email: string) {
  await p.goto(`${BASE}/kayit`);
  await p.fill('input[name="name"]', name);
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', "TestSifre123");
  await p.check('input[name="kvkk"]');
  await captcha(p);
  await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
  if (p.url().endsWith("/dogrula-bekleniyor")) {
    const link = new URL(await mailLink(email, "/dogrula"));
    await p.goto(`${BASE}${link.pathname}${link.search}`);
    await p.getByRole("button", { name: "Adresimi doğrula" }).click();
    await p.getByText("E-posta adresiniz doğrulandı").waitFor();
  }
}

async function login(p: Page, email: string, password: string) {
  await p.goto(`${BASE}/giris`);
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', password);
  await captcha(p);
  await p.click('main button[type="submit"]');
  await p.waitForURL((u) => !u.pathname.startsWith("/giris"));
}

async function main() {
  const creds = fs.readFileSync(process.env.E2E_CREDS || "ADMIN_CREDENTIALS.local.txt", "utf8");
  const adminPass = creds.match(/Şifre: (.+)/)![1].trim();
  const adminEmail = creds.match(/E-posta: (.+)/)![1].trim();
  run('DELETE FROM RateLimit');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const userEmail = `e2e.kullanici.${ts}@example.com`;
  const repEmail = `e2e.yetkili.${ts}@example.com`;
  const companyName = `E2E Test Firması ${ts}`;
  const title = `E2E test şikayeti ${ts}: ürün teslim edilmedi`;
  let photoOn = true;
  let complaintId = "";
  let companySlug = "";

  const user = await newPage(browser);
  const admin = await newPage(browser);
  const rep = await newPage(browser);
  const anon = await newPage(browser);

  await step("Kayıt ve e-posta doğrulama", async () => {
    await signup(user, "Deneme Kullanıcı", userEmail);
    const u = one("select emailVerified from User where email=?", userEmail);
    check("Kayıt ve e-posta doğrulama", !!u?.emailVerified);
  });

  await step("Şikayet formu + kişisel veri uyarısı", async () => {
    await user.goto(`${BASE}/sikayet-yaz`);
    await user.fill('[data-testid="company-search"]', companyName);
    await user.getByText("yeni firma olarak eklenecek").waitFor();
    await user.selectOption('select[name="categoryId"]', { label: "📦 Kargo ve Lojistik" });
    await user.fill('input[name="title"]', title);
    await user.fill('textarea[name="body"]', "Siparişimi iki hafta önce verdim ama hâlâ teslim edilmedi. Bana 0532 123 45 67 numarasından ulaşabilirler, iade için IBAN TR12 0006 1005 1978 6457 8413 26 verdim. Çözüm bekliyorum.");
    await user.getByTestId("pii-warning").waitFor();
    // Fotoğraf yükleme
    const img = path.join(process.cwd(), "tests", "ornek-foto.png");
    if (!fs.existsSync(img)) {
      await anon.setContent(`<div style="width:480px;height:300px;font-family:sans-serif;background:#fff7ed;border:2px solid #fdba74;padding:24px;box-sizing:border-box"><h2 style="margin:0 0 12px">ÖRNEK KARGO TAKİP</h2><p>Gönderi durumu: <b>Aktarma merkezinde</b></p><p>Son güncelleme: 14 gün önce</p><p style="color:#9a3412">(Test amaçlı sahte görsel)</p></div>`);
      fs.writeFileSync(img, await anon.screenshot({ clip: { x: 0, y: 0, width: 480, height: 300 } }));
    }
    photoOn = (await user.locator('input[name="photoPick"]').count()) > 0;
    if (photoOn) {
      const vid = path.join("/tmp", "e2e-video.mp4");
      if (!fs.existsSync(vid)) execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "testsrc=size=160x120:rate=10:duration=1", "-pix_fmt", "yuv420p", "-movflags", "+faststart", vid], { stdio: "pipe" });
      await user.setInputFiles('input[name="photoPick"]', [img, img]);
      await user.setInputFiles('input[name="videoPick"]', vid);
      await user.waitForFunction(() => document.querySelectorAll('input[name="attachment"]').length === 3, null, { timeout: 30000 });
    }
    await user.check('input[name="terms"]');
    await captcha(user);
    await user.evaluate(() => window.scrollTo(0, 0));
    await user.screenshot({ caret: "initial", path: path.join(SHOTS, "04-sikayet-formu.png"), fullPage: true });
    check("Şikayet formu + kişisel veri uyarısı", true);
    await user.click('main button[type="submit"]');
    await user.waitForURL("**/profil?yeni=*");
    complaintId = new URL(user.url()).searchParams.get("yeni")!;
    await user.getByText("Onay bekliyor").first().waitFor();
    const c = one("select c.*, co.name as companyName, co.slug as companySlug, co.nameNorm as nameNorm from Complaint c join Company co on co.id=c.companyId where c.id=?", complaintId)!;
    companySlug = c.companySlug;
    check("Şikayet gönderildi, durum 'pending'", c.status === "PENDING", c.id);
    check("Yeni firma oluşturuldu", c.companyName === companyName, companySlug);
    check("IP + zaman damgası saklandı (5651)", !!c.ip && !!c.createdAt, `ip=${c.ip}, ${c.createdAt}`);
    check("Telefon ve IBAN maskelendi", !!c.piiMasked && !c.body.includes("0532 123 45 67") && !c.body.includes("TR12 0006") && c.body.includes("05** *** ** 67"));
    check("Arama sütunları normalize yazıldı (nameNorm, searchText)", c.nameNorm === companyName.toLowerCase().replace(/ı/g, "i").replace(/ş/g, "s").replace(/ü/g, "u").replace(/ç/g, "c").replace(/ö/g, "o").replace(/ğ/g, "g") && c.searchText.includes("teslim edilmedi"));
    if (photoOn) {
      const photo = one("select * from Attachment where complaintId=? and kind='PHOTO'", complaintId);
      const video = one("select * from Attachment where complaintId=? and kind='VIDEO'", complaintId);
      check("2 fotoğraf + 1 video şikayete bağlandı", !!photo && !!video && one("select count(*) n from Attachment where complaintId=?", complaintId)?.n === 3);
      const priv = await anon.request.get(`${BASE}/api/uploads/${photo?.name}`);
      check("Onaysız şikayetin eki herkese kapalı (404)", priv.status() === 404, `HTTP ${priv.status()}`);
      const up = await user.request.get(`${BASE}/api/uploads/${photo?.name}`);
      const upBuf = Buffer.from(await up.body());
      check("Sahibi fotoğrafı okuyabiliyor (PNG)", up.status() === 200 && up.headers()["content-type"] === "image/png" && upBuf[0] === 0x89, `${upBuf.length} bayt`);
      const rg = await user.request.get(`${BASE}/api/uploads/${video?.name}`, { headers: { Range: "bytes=0-99" } });
      check("Video Range isteği 206 + Content-Range", rg.status() === 206 && /^bytes 0-99\//.test(rg.headers()["content-range"] || "") && rg.headers()["content-type"] === "video/mp4" && (await rg.body()).length === 100, `HTTP ${rg.status()} ${rg.headers()["content-range"]}`);
    } else {
      check("Yükleme kapalı: yükleme alanı gizli", true);
      const up = await anon.request.get(`${BASE}/api/uploads/${"a".repeat(32)}.png`);
      check("Yükleme kapalı: /api/uploads 404 döner", up.status() === 404);
    }
    await user.evaluate(() => window.scrollTo(0, 0));
    await user.screenshot({ caret: "initial", path: path.join(SHOTS, "07-profil.png"), fullPage: true });
  });

  await step("Onaysız şikayet herkese kapalı", async () => {
    const r = await anon.goto(`${BASE}/sikayet/${complaintId}`);
    check("Onaysız şikayet herkese kapalı", r?.status() === 404, `HTTP ${r?.status()}`);
  });

  await step("Admin onayı", async () => {
    await login(admin, adminEmail, adminPass);
    await admin.goto(`${BASE}/admin?sekme=bekleyen`);
    const item = admin.getByTestId("pending-item").filter({ hasText: title });
    await item.waitFor();
    await admin.screenshot({ caret: "initial", path: path.join(SHOTS, "05-admin-paneli.png"), fullPage: false });
    if (photoOn) {
      check("Admin listede ekler görünüyor (2 foto + 1 video)", (await item.locator("img").count()) === 2 && (await item.locator("video").count()) === 1);
      await admin.goto(`${BASE}/admin/sikayet/${complaintId}`);
      check("Admin ayrıntı sayfasında ekler + sil düğmeleri", (await admin.locator('[data-testid="delete-attachment"]').count()) === 3);
      const vsrc = (await admin.locator("video").getAttribute("src"))!.split("#")[0];
      const ar = await admin.request.get(`${BASE}${vsrc}`, { headers: { Range: "bytes=0-9" } });
      check("Admin bekleyen videoyu oynatabiliyor (206)", ar.status() === 206);
      await admin.goto(`${BASE}/admin?sekme=bekleyen`);
    }
    await item.getByRole("button", { name: /Onayla/ }).click();
    await admin.waitForLoadState("networkidle");
    const c = one("select status, approvedAt from Complaint where id=?", complaintId)!;
    if (photoOn) {
      const v = one("select name, size from Attachment where complaintId=? and kind='VIDEO'", complaintId)!;
      const full = await anon.request.get(`${BASE}/api/uploads/${v.name}`);
      check("Onaydan sonra video herkese açık (200, video/mp4, Accept-Ranges)", full.status() === 200 && full.headers()["content-type"] === "video/mp4" && full.headers()["accept-ranges"] === "bytes" && (await full.body()).length === v.size);
      const part = await anon.request.get(`${BASE}/api/uploads/${v.name}`, { headers: { Range: "bytes=100-199" } });
      check("Onaydan sonra Range 206 (100-199)", part.status() === 206 && part.headers()["content-range"] === `bytes 100-199/${v.size}` && (await part.body()).length === 100);
      const suf = await anon.request.get(`${BASE}/api/uploads/${v.name}`, { headers: { Range: "bytes=-50" } });
      check("Suffix Range (-50) 206", suf.status() === 206 && (await suf.body()).length === 50);
      const bad = await anon.request.get(`${BASE}/api/uploads/${v.name}`, { headers: { Range: `bytes=${v.size + 10}-` } });
      check("Aralık dışı Range 416", bad.status() === 416);
    }
    check("Admin onayı", c.status === "APPROVED" && !!c.approvedAt);
  });

  await step("Şikayet herkese açık yayında", async () => {
    const r = await anon.goto(`${BASE}/sikayet/${complaintId}`);
    const html = await anon.content();
    check("Şikayet herkese açık yayında", r?.status() === 200 && html.includes(title.replace(/:/g, ":")));
    await anon.goto(BASE);
    check("Ana sayfada son şikayetlerde görünüyor", (await anon.content()).includes(title));
    await anon.goto(`${BASE}/sikayetler?q=${encodeURIComponent(ts)}`);
    check("Arama sonucu buluyor", (await anon.content()).includes(title));
    // Türkçe karakter ve büyük/küçük harf duyarsız arama (SQLite LIKE bunu tek başına yapamaz)
    for (const q of ["ÜRÜN TESLİM", "urun teslim", "ŞİKAYETİ", "sikayeti " + ts, "E2E TEST FİRMASI", "firmasi " + ts]) {
      await anon.goto(`${BASE}/sikayetler?q=${encodeURIComponent(q)}`);
      check(`Türkçe duyarsız arama: "${q}"`, (await anon.content()).includes(title));
    }
    await anon.goto(`${BASE}/firmalar?q=${encodeURIComponent("E2E TEST FİRMASI " + ts)}`);
    check("Firma listesinde Türkçe duyarsız arama", (await anon.content()).includes(companyName));
    const ac = await anon.request.get(`${BASE}/api/companies?q=${encodeURIComponent("e2e test firmasi " + ts)}`);
    check("Firma otomatik tamamlama (API) Türkçe duyarsız", (await ac.json()).some((x: { name: string }) => x.name === companyName));
  });

  await step("Firma sahiplenme başvurusu", async () => {
    await signup(rep, "Firma Yetkilisi Test", repEmail);
    await rep.goto(`${BASE}/firma/${companySlug}/sahiplen`);
    await rep.fill('input[name="position"]', "Müşteri Hizmetleri Müdürü");
    await rep.fill('input[name="phone"]', "0212 555 00 00");
    await rep.click('main button[type="submit"]');
    await rep.getByText("Başvurunuz alındı").waitFor();
    check("Firma sahiplenme başvurusu", true);
  });

  await step("Admin firma başvurusunu onayladı", async () => {
    await admin.goto(`${BASE}/admin?sekme=sahiplenme`);
    const item = admin.getByTestId("claim-item").filter({ hasText: companyName });
    await item.getByRole("button", { name: /Onayla/ }).click();
    await admin.waitForLoadState("networkidle");
    const u = one("select co.slug as slug, co.claimed as claimed from User u join Company co on co.id=u.companyId where u.email=?", repEmail);
    check("Admin firma başvurusunu onayladı", u?.slug === companySlug && !!u?.claimed);
  });

  await step("Firma herkese açık cevap verdi", async () => {
    await rep.goto(`${BASE}/sikayet/${complaintId}`);
    const f = rep.getByTestId("reply-form");
    await f.locator("textarea").fill("Merhaba, yaşadığınız sorun için özür dileriz. Siparişiniz bugün kargoya verildi, takip numarası e-postanıza iletildi.");
    await f.getByRole("button").click();
    await rep.getByText("Cevabınız yayınlandı").waitFor();
    await anon.goto(`${BASE}/sikayet/${complaintId}`);
    check("Firma herkese açık cevap verdi", (await anon.content()).includes("Firma Yetkilisi"));
  });

  await step("Şikayetçi 'Çözüldü' işaretledi ve puanladı", async () => {
    await user.goto(`${BASE}/sikayet/${complaintId}`);
    const f = user.getByTestId("resolve-form");
    await f.getByLabel("5 yıldız").click();
    await f.getByRole("button", { name: /Çözüldü olarak işaretle/ }).click();
    await user.getByText("Şikayetçi bu sorunu çözüldü olarak işaretledi").waitFor();
    const c = one("select resolved, rating from Complaint where id=?", complaintId)!;
    check("Şikayetçi 'Çözüldü' işaretledi ve puanladı", !!c.resolved && c.rating === 5);
  });

  await step("Firma sayfası istatistikleri", async () => {
    await anon.goto(`${BASE}/firma/${companySlug}`);
    const txt = await anon.locator("main").innerText();
    check("Firma sayfası istatistikleri (karne)", txt.includes("%100") && txt.includes("5,0 / 5") && txt.includes("Yeterli veri yok"), "1 şikayet, %100 cevap, 1 çözülen, 5,0/5, az veride not yok");
  });

  await step("Şikayeti bildir", async () => {
    await anon.goto(`${BASE}/sikayet/${complaintId}`);
    await anon.getByText("Şikayeti bildir").click();
    await anon.selectOption('select[name="reason"]', "Kişisel veri içeriyor");
    await anon.getByRole("button", { name: "Bildir" }).click();
    await anon.getByText("Bildiriminiz alındı").waitFor();
    await admin.goto(`${BASE}/admin?sekme=bildirimler`);
    check("Şikayeti bildir → admin panelde görünüyor", (await admin.content()).includes(title));
  });

  await step("İçerik kaldırma talebi", async () => {
    await anon.goto(`${BASE}/icerik-kaldirma?link=${encodeURIComponent(`${BASE}/sikayet/${complaintId}`)}`);
    await anon.fill('input[name="name"]', "Test Hak Sahibi");
    await anon.fill('input[name="email"]', "hak.sahibi@example.com");
    await anon.selectOption('select[name="reason"]', "Gerçeğe aykırı beyan");
    await anon.fill('textarea[name="details"]', "Bu şikayetteki ifadeler gerçeğe aykırıdır, test amaçlı kaldırma talebidir.");
    await anon.check('input[name="consent"]');
    await anon.click('main button[type="submit"]');
    await anon.getByText("Talebiniz alındı").waitFor();
    const r = one("select id from RemovalRequest where complaintId=? order by createdAt desc", complaintId);
    check("İçerik kaldırma talebi kaydedildi ve şikayetle eşleşti", !!r);
  });

  await step("Admin düzenleme", async () => {
    await admin.goto(`${BASE}/admin/sikayet/${complaintId}`);
    await admin.fill('input[name="title"]', title + " (düzenlendi)");
    await admin.locator("form").filter({ has: admin.locator('input[name="title"]') }).getByRole("button", { name: "Kaydet" }).click();
    await admin.getByText("Kaydedildi.").waitFor();
    const c = one("select title, searchText from Complaint where id=?", complaintId)!;
    check("Admin düzenleme", c.title.endsWith("(düzenlendi)") && c.searchText.includes("duzenlendi"));
    await admin.fill('input[name="title"]', title);
    await admin.locator("form").filter({ has: admin.locator('input[name="title"]') }).getByRole("button", { name: "Kaydet" }).click();
    await admin.getByText("Kaydedildi.").waitFor();
  });

  await step("Yetkisiz admin erişimi engelli", async () => {
    await user.goto(`${BASE}/admin`);
    check("Yetkisiz admin erişimi engelli", new URL(user.url()).pathname === "/giris");
  });

  await step("Hız sınırlama (giriş)", async () => {
    const p = await newPage(browser);
    let blockedAt = 0;
    for (let i = 1; i <= 14 && !blockedAt; i++) {
      await p.goto(`${BASE}/giris`);
      await p.fill('input[name="email"]', "yok@example.com");
      await p.fill('input[name="password"]', "yanlis-sifre-" + i);
      await captcha(p);
      await p.click('main button[type="submit"]');
      await p.getByText(/E-posta veya şifre hatalı|Çok fazla giriş denemesi/).waitFor();
      if (await p.getByText("Çok fazla giriş denemesi").count()) blockedAt = i;
    }
    check("Hız sınırlama: fazla giriş denemesi engellendi", blockedAt > 0 && blockedAt <= 11, `${blockedAt}. denemede`);
    const rl = one("select count from RateLimit where key like 'login:%'");
    check("Hız sınırlama kaydı D1'de tutuluyor", !!rl);
    run("DELETE FROM RateLimit");
  });

  // Ekran görüntüleri
  await step("Ekran görüntüleri", async () => {
    await anon.goto(BASE);
    await anon.evaluate(() => window.scrollTo(0, 0));
    await anon.screenshot({ caret: "initial", path: path.join(SHOTS, "01-ana-sayfa.png"), fullPage: true });
    await anon.goto(`${BASE}/sikayet/${complaintId}`);
    await anon.evaluate(() => window.scrollTo(0, 0));
    await anon.screenshot({ caret: "initial", path: path.join(SHOTS, "02-sikayet-detay.png"), fullPage: true });
    await anon.goto(`${BASE}/firma/ornek-kargo`);
    await anon.evaluate(() => window.scrollTo(0, 0));
    await anon.screenshot({ caret: "initial", path: path.join(SHOTS, "03-firma-sayfasi.png"), fullPage: true });
    await admin.goto(`${BASE}/admin?sekme=bildirimler`);
    await admin.screenshot({ caret: "initial", path: path.join(SHOTS, "06-admin-bildirimler.png"), fullPage: false });
    const m = await newPage(browser, true);
    await m.goto(BASE);
    await m.screenshot({ caret: "initial", path: path.join(SHOTS, "08-ana-sayfa-mobil.png"), fullPage: false });
    await m.goto(`${BASE}/sikayet/${complaintId}`);
    await m.screenshot({ caret: "initial", path: path.join(SHOTS, "09-sikayet-detay-mobil.png"), fullPage: false });
    await m.goto(`${BASE}/yasal/kvkk`);
    await m.screenshot({ caret: "initial", path: path.join(SHOTS, "10-kvkk-mobil.png"), fullPage: false });
    check("Ekran görüntüleri", true, SHOTS);
  });

  await browser.close();
  console.log(consoleErrors.length ? `\nTarayıcı konsol hataları:\n${consoleErrors.join("\n")}` : "\nTarayıcı konsol hatası yok.");
  const failed = results.filter((r) => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} kontrol başarılı`);
  process.exit(failed.length ? 1 : 0);
}

main();
