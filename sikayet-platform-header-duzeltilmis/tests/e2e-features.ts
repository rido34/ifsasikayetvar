// Yeni özellikler için uçtan uca test: şifremi unuttum, e-posta doğrulama, bildirimler, firma e-postası (opt-out/üst sınır),
// yorumlar, beğen/beğenme, iletişim + yardım, Turnstile alanı. Çalıştırma (wrangler dev, EMAIL_ENABLED=true MAIL_PROVIDER=log ve
// Turnstile test anahtarlarıyla açık):
//   E2E_STATE=/tmp/sh-state E2E_CREDS=/tmp/sh-creds.txt MAIL_LOG=/tmp/wd.log APP_URL=http://localhost:3231 npx tsx tests/e2e-features.ts
import { chromium, type Page, type Browser } from "playwright";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const BASE = process.env.APP_URL || "http://localhost:3231";
const STATE = process.env.E2E_STATE || ".wrangler/state";
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const D1_DIR = `${STATE}/v3/d1/miniflare-D1DatabaseObject/`;
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
function all(sql: string, ...args: (string | number)[]): Row[] {
  const d = new DatabaseSync(d1File, { readOnly: true });
  try { return d.prepare(sql).all(...args) as Row[]; } finally { d.close(); }
}
const one = (sql: string, ...args: (string | number)[]) => all(sql, ...args)[0];
const run = (sql: string) => execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--persist-to", STATE, "--command", sql], { stdio: "pipe" });
const results: [string, boolean][] = [];
const consoleErrors: string[] = [];
const ts = Date.now().toString().slice(-6);
const MAIL_LOG = process.env.MAIL_LOG!;

function check(name: string, ok: boolean, info?: string) {
  results.push([name, ok]);
  console.log(`${ok ? "✅" : "❌"} ${name}${info ? " — " + info : ""}`);
}
async function step(name: string, fn: () => Promise<void>) {
  try { await fn(); } catch (e) { check(name, false, (e as Error).message.split("\n").slice(0, 3).join(" | ")); }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function newPage(b: Browser) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "tr-TR" });
  await ctx.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => consoleErrors.push(`${p.url()} :: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/status of (40[1-9]|429)/.test(m.text())) consoleErrors.push(`${p.url()} :: ${m.text().slice(-300)}`); });
  return p;
}
async function captcha(p: Page) {
  if (await p.locator('input[name="cf-turnstile-response"]').count())
    await p.waitForFunction(() => !!(document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement)?.value, null, { timeout: 30000 });
}
const mailBlocks = (to: string) => fs.readFileSync(MAIL_LOG, "utf8").split("[mail-log] ").filter((b) => b.startsWith(`to=${to} `));
const mailCount = (to: string, subj = "") => mailBlocks(to).filter((b) => b.includes(subj)).length;
async function mailLink(to: string, frag: string, subj = ""): Promise<string> {
  for (let i = 0; i < 60; i++) {
    const bl = mailBlocks(to).filter((b) => b.includes(subj));
    const last = bl[bl.length - 1];
    const m = last && new RegExp(`https?://[^\\s]*${frag}[^\\s]*`).exec(last);
    if (m) return m[0];
    await sleep(500);
  }
  throw new Error(`${to} e-postasında ${frag} linki yok`);
}
const path = (u: string) => { const x = new URL(u); return `${BASE}${x.pathname}${x.search}`; };

async function signupRaw(p: Page, name: string, email: string, password = "TestSifre123") {
  await p.goto(`${BASE}/kayit`);
  await p.fill('input[name="name"]', name);
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', password);
  await p.check('input[name="kvkk"]');
  await captcha(p);
  await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
}
async function verifyViaMail(p: Page, email: string) {
  await p.goto(path(await mailLink(email, "/dogrula")));
  await p.getByRole("button", { name: "Adresimi doğrula" }).click();
  await p.getByText("E-posta adresiniz doğrulandı").waitFor();
}
async function signup(p: Page, name: string, email: string) { await signupRaw(p, name, email); await verifyViaMail(p, email); }
async function login(p: Page, email: string, password: string) {
  await p.goto(`${BASE}/giris`);
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', password);
  await captcha(p);
  await p.click('main button[type="submit"]');
}
async function newComplaint(p: Page, company: string, title: string): Promise<string> {
  await p.goto(`${BASE}/sikayet-yaz`);
  await p.fill('[data-testid="company-search"]', company);
  await p.getByText("yeni firma olarak eklenecek").or(p.getByText(company).first()).first().waitFor();
  await p.selectOption('select[name="categoryId"]', { index: 1 });
  await p.fill('input[name="title"]', title);
  await p.fill('textarea[name="body"]', "Bu bir test şikayetidir; sipariş verdim ancak ürün ulaşmadı ve kimse geri dönüş yapmadı. Çözüm bekliyorum.");
  await p.check('input[name="terms"]');
  await captcha(p);
  await p.click('main button[type="submit"]');
  await p.waitForURL("**/profil?yeni=*");
  return new URL(p.url()).searchParams.get("yeni")!;
}
async function adminApprove(admin: Page, title: string) {
  await admin.goto(`${BASE}/admin`);
  await admin.getByTestId("pending-item").filter({ hasText: title }).getByRole("button", { name: /Onayla/ }).click();
  await admin.waitForLoadState("networkidle");
}

async function main() {
  const creds = fs.readFileSync(process.env.E2E_CREDS || "ADMIN_CREDENTIALS.local.txt", "utf8");
  const adminPass = creds.match(/Şifre: (.+)/)![1].trim();
  const adminEmail = creds.match(/E-posta: (.+)/)![1].trim();
  run("DELETE FROM RateLimit");
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const A = `e2f.sahip.${ts}@example.com`, R = `e2f.yetkili.${ts}@example.com`, C = `e2f.yorumcu.${ts}@example.com`, B = `e2f.dogrulanmamis.${ts}@example.com`;
  const co1 = `E2F Firma ${ts}`, coMail1 = `firma1.${ts}@example.com`, coMail2 = `firma2.${ts}@example.com`;
  const pa = await newPage(browser), pr = await newPage(browser), pc = await newPage(browser), pb = await newPage(browser), admin = await newPage(browser), anon = await newPage(browser);
  let id1 = "", id2 = "", id3 = "", id4 = "", id5 = "";
  const T = (n: number) => `E2F ${ts} şikayet ${n}: ürün teslim edilmedi`;

  // ---------- Turnstile alanı + gezinme bağlantıları ----------
  await step("Turnstile alanı formlarda var, jeton doluyor", async () => {
    for (const u of ["/giris", "/kayit", "/sifremi-unuttum", "/iletisim"]) {
      await anon.goto(`${BASE}${u}`);
      await captcha(anon);
      check(`Turnstile ${u}`, (await anon.getByTestId("turnstile").count()) === 1 && !!(await anon.inputValue('input[name="cf-turnstile-response"]')));
    }
    await anon.goto(`${BASE}/`);
    check("Başlıkta Yardım + İletişim bağlantısı", (await anon.locator('header a[href="/yardim"]').count()) > 0 && (await anon.locator('header a[href="/iletisim"]').count()) > 0);
    check("Altbilgide Yardım + İletişim bağlantısı", (await anon.locator('footer a[href="/yardim"]').count()) > 0 && (await anon.locator('footer a[href="/iletisim"]').count()) > 0);
  });

  // ---------- Kayıt + doğrulama ----------
  await step("Kayıt → doğrulama e-postası (süreli, tek kullanımlık, GET'te yanmaz)", async () => {
    await signupRaw(pa, "Sahip Kullanıcı", A);
    check("Kayıttan sonra doğrulama bekleme sayfası", pa.url().endsWith("/dogrula-bekleniyor"));
    const u = one("select emailVerified, verifyToken, verifyExpires from User where email=?", A);
    const link = await mailLink(A, "/dogrula");
    const token = new URL(link).searchParams.get("token")!;
    check("Doğrulanmamış; token düz saklanmıyor (özet), süre var", !u.emailVerified && u.verifyToken && u.verifyToken !== token && u.verifyToken.length === 64 && !!u.verifyExpires);
    await pa.goto(`${BASE}/sikayet-yaz`);
    check("Doğrulanmamış kullanıcı şikayet yazamıyor", (await pa.getByText("önce e-posta adresinizi doğrulamalısınız").count()) > 0 && (await pa.locator('input[name="title"]').count()) === 0);
    await pa.goto(path(link));
    check("Linki açmak (GET) tokenı tüketmiyor", !one("select emailVerified e from User where email=?", A).e);
    await pa.getByRole("button", { name: "Adresimi doğrula" }).click();
    await pa.getByText("E-posta adresiniz doğrulandı").waitFor();
    check("Düğmeyle doğrulandı", !!one("select emailVerified e from User where email=?", A).e && one("select verifyToken t from User where email=?", A).t === null);
    await pa.goto(path(link));
    check("Kullanılmış link geçersiz", (await pa.getByText("geçersiz, süresi dolmuş veya kullanılmış").count()) > 0);
  });

  await step("Doğrulama: tekrar gönder, eski link ölür, süresi dolan link geçersiz, doğrulanmamış oy yok", async () => {
    await signupRaw(pb, "Doğrulanmamış Kişi", B);
    const old = await mailLink(B, "/dogrula");
    const n0 = mailCount(B, "doğrulayın");
    await pb.goto(`${BASE}/dogrula-bekleniyor`);
    await pb.getByTestId("resend").click();
    await pb.getByText("Yeni link gönderildi").waitFor();
    for (let i = 0; i < 20 && mailCount(B, "doğrulayın") === n0; i++) await sleep(300);
    check("Tekrar gönder yeni e-posta yolladı", mailCount(B, "doğrulayın") === n0 + 1);
    const fresh = await mailLink(B, "/dogrula");
    check("Yeni link farklı", fresh !== old);
    await pb.goto(path(old));
    check("Eski link artık geçersiz", (await pb.getByText("geçersiz, süresi dolmuş veya kullanılmış").count()) > 0);
    const v = await pb.request.post(`${BASE}/api/vote`, { data: { type: "COMPLAINT", id: "x", value: 1 } });
    check("Doğrulanmamış kullanıcı oy veremiyor (403)", v.status() === 403);
    run(`UPDATE User SET verifyExpires='2000-01-01T00:00:00.000Z' WHERE email='${B}'`);
    await pb.goto(path(fresh));
    check("Süresi dolan doğrulama linki geçersiz", (await pb.getByText("geçersiz, süresi dolmuş veya kullanılmış").count()) > 0);
  });

  // ---------- Şifremi unuttum ----------
  await step("Şifremi unuttum: bağlantı, genel yanıt, tek kullanımlık süreli token", async () => {
    await anon.goto(`${BASE}/giris`);
    await anon.getByRole("link", { name: "Şifremi unuttum" }).click();
    await anon.waitForURL("**/sifremi-unuttum");
    await anon.fill('input[name="email"]', A);
    await captcha(anon);
    await anon.click('main button[type="submit"]');
    const t1txt = await anon.getByText("kayıtlı bir hesap varsa").innerText();
    await anon.goto(`${BASE}/sifremi-unuttum`);
    await anon.fill('input[name="email"]', `yok.${ts}@example.com`);
    await captcha(anon);
    await anon.click('main button[type="submit"]');
    const t2txt = await anon.getByText("kayıtlı bir hesap varsa").innerText();
    check("Hesap var/yok aynı yanıt (e-posta ifşa edilmiyor)", t1txt === t2txt);
    await sleep(800);
    check("Yalnızca kayıtlı adrese e-posta gitti", mailCount(A, "Şifre sıfırlama") === 1 && mailCount(`yok.${ts}@example.com`) === 0);
    const link = await mailLink(A, "/sifre-sifirla", "Şifre sıfırlama");
    const token = new URL(link).searchParams.get("token")!;
    const pr1 = one("select tokenHash, expiresAt, usedAt from PasswordReset pr join User u on u.id=pr.userId where u.email=?", A);
    check("Token düz saklanmıyor, 1 saatlik süre var", pr1.tokenHash !== token && pr1.tokenHash.length === 64 && new Date(pr1.expiresAt).getTime() - Date.now() < 3700_000 && new Date(pr1.expiresAt).getTime() > Date.now());
    await anon.goto(path(link));
    await anon.fill('input[name="password"]', "YeniSifre456!");
    await anon.fill('input[name="password2"]', "BaskaSifre456!");
    await anon.click('main button[type="submit"]');
    await anon.getByText("Şifreler aynı değil").waitFor();
    await anon.fill('input[name="password"]', "YeniSifre456!");
    await anon.fill('input[name="password2"]', "YeniSifre456!");
    await anon.click('main button[type="submit"]');
    await anon.waitForURL("**/giris?sifre=yenilendi");
    check("Sıfırlama sonrası giriş sayfasında onay", (await anon.getByTestId("reset-done").count()) === 1);
    await login(anon, A, "TestSifre123");
    await anon.getByText("E-posta veya şifre hatalı").waitFor();
    check("Eski şifre artık çalışmıyor", true);
    await login(anon, A, "YeniSifre456!");
    await anon.waitForURL((u) => !u.pathname.startsWith("/giris"));
    check("Yeni şifreyle giriş", true);
    await anon.context().clearCookies(); await anon.context().addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
    await anon.goto(path(link));
    check("Kullanılmış sıfırlama linki geçersiz (tek kullanımlık)", (await anon.getByText("Link geçersiz veya süresi dolmuş").count()) === 1);
    for (let k = 0; k < 2; k++) {
      await anon.goto(`${BASE}/sifremi-unuttum`);
      await anon.fill('input[name="email"]', A); await captcha(anon); await anon.click('main button[type="submit"]');
      await anon.getByText("kayıtlı bir hesap varsa").waitFor();
      await sleep(500);
    }
    const unused = one("select count(*) n from PasswordReset pr join User u on u.id=pr.userId where u.email=? and pr.usedAt is null", A).n;
    check("Yeni istek öncekileri geçersiz kılıyor (1 aktif token)", unused === 1);
    const lk = await mailLink(A, "/sifre-sifirla", "Şifre sıfırlama");
    run(`UPDATE PasswordReset SET expiresAt='2000-01-01T00:00:00.000Z' WHERE usedAt IS NULL AND userId=(SELECT id FROM User WHERE email='${A}')`);
    await anon.goto(path(lk));
    check("Süresi dolan sıfırlama linki geçersiz", (await anon.getByText("Link geçersiz veya süresi dolmuş").count()) === 1);
    run("DELETE FROM RateLimit");
  });

  // ---------- Bildirimler + firma e-postası ----------
  await step("Hazırlık: giriş, admin, firma yetkilisi", async () => {
    await login(pa, A, "YeniSifre456!"); await pa.waitForURL((u) => !u.pathname.startsWith("/giris"));
    await login(admin, adminEmail, adminPass); await admin.waitForURL((u) => !u.pathname.startsWith("/giris"));
    await signup(pr, "Firma Yetkilisi", R);
    await signup(pc, "Yorumcu Kişi", C);
    check("Hazırlık", true);
  });

  await step("Şikayet onayı: şikayetçiye bildirim+e-posta, firmaya e-posta (tek kayıt)", async () => {
    id1 = await newComplaint(pa, co1, T(1));
    await admin.goto(`${BASE}/admin/sikayet/${id1}`);
    await admin.fill('[data-testid="admin-company-email"] input[name="contactEmail"]', "gecersiz-eposta");
    await admin.locator('[data-testid="admin-company-email"]').getByRole("button", { name: "Kaydet" }).click();
    await admin.waitForLoadState("networkidle");
    await admin.fill('[data-testid="admin-company-email"] input[name="contactEmail"]', coMail1);
    await admin.locator('[data-testid="admin-company-email"]').getByRole("button", { name: "Kaydet" }).click();
    await admin.getByText("E-posta kaydedildi.").waitFor();
    check("Admin firma e-postasını kaydetti", one("select contactEmail e from Company where name=?", co1).e === coMail1);
    await adminApprove(admin, T(1));
    await sleep(800);
    check("Şikayetçiye sitede bildirim", !!one("select type from Notification n join User u on u.id=n.userId where u.email=? and n.type='COMPLAINT_APPROVED'", A));
    check("Şikayetçiye 'yayında' e-postası", mailCount(A, "Şikayetiniz yayında") === 1);
    check("Firma e-postasına 'Hakkınızda şikayet var' (özet + şikayet linki + sahiplenme linki + çıkış linki)", (() => {
      const b = mailBlocks(coMail1).find((x) => x.includes("Hakkınızda şikayet var")) || "";
      return b.includes(`/sikayet/${id1}`) && b.includes("/sahiplen") && b.includes("/firma-bildirim-iptal?e=") && b.includes("ürün ulaşmadı");
    })());
    check("Gönderim adminde kayıtlı (SENT)", one("select status s from CompanyMailLog where complaintId=?", id1)?.s === "SENT");
    let dup = false;
    try { run(`INSERT INTO CompanyMailLog (id, companyId, complaintId, toEmail, status) VALUES ('dup${ts}', (SELECT id FROM Company WHERE name='${co1}'), '${id1}', 'x@example.com', 'SENT')`); } catch { dup = true; }
    check("Şikayet başına tek kayıt (benzersiz kısıt)", dup);
    await admin.goto(`${BASE}/admin?sekme=firmaeposta`);
    check("Admin 'Firma e-posta kayıtları' sekmesi kaydı gösteriyor", (await admin.getByTestId("company-mail-log").filter({ hasText: co1 }).count()) >= 1);
  });

  await step("Firma yetkilisi: iletişim e-postası düzenleme", async () => {
    run(`UPDATE Company SET claimed=1 WHERE name='${co1}'`);
    run(`UPDATE User SET companyId=(SELECT id FROM Company WHERE name='${co1}') WHERE email='${R}'`);
    await pr.goto(`${BASE}/firma-paneli`);
    await pr.fill('[data-testid="company-email-form"] input[name="contactEmail"]', "bozuk");
    await pr.evaluate(() => (document.querySelector('[data-testid="company-email-form"] input[name="contactEmail"]') as HTMLInputElement).setAttribute("type", "text"));
    await pr.locator('[data-testid="company-email-form"] button').click();
    await pr.getByText("Geçerli bir e-posta yazın").waitFor();
    check("Geçersiz e-posta kaydedilmiyor", one("select contactEmail e from Company where name=?", co1).e === coMail1);
    await pr.fill('[data-testid="company-email-form"] input[name="contactEmail"]', coMail2);
    await pr.locator('[data-testid="company-email-form"] button').click();
    await pr.getByText("İletişim e-postası kaydedildi").waitFor();
    check("Firma yetkilisi e-postayı güncelledi", one("select contactEmail e from Company where name=?", co1).e === coMail2);
    await pc.goto(`${BASE}/firma-paneli`);
    check("Firma yetkilisi olmayan kullanıcı panele giremiyor", new URL(pc.url()).pathname === "/profil");
  });

  await step("Firma cevabı: şikayetçiye bildirim + e-posta", async () => {
    await pr.goto(`${BASE}/sikayet/${id1}`);
    await pr.fill('[data-testid="reply-form"] textarea[name="body"]', "Merhaba, siparişinizi inceliyoruz, kısa sürede dönüş yapacağız.");
    await pr.locator('[data-testid="reply-form"] button[type="submit"]').click();
    await pr.getByText("Cevabınız yayınlandı").waitFor();
    await sleep(600);
    check("Şikayetçiye 'firma cevap verdi' bildirimi", !!one("select 1 x from Notification n join User u on u.id=n.userId where u.email=? and n.type='COMPANY_REPLY'", A));
    check("Şikayetçiye 'firma cevap verdi' e-postası", mailCount(A, "Firma şikayetinize cevap verdi") === 1);
  });

  await step("Yeni onaylı şikayet: firma hesabına bildirim+e-posta; firma e-postası; üst sınır; opt-out", async () => {
    id2 = await newComplaint(pa, co1, T(2));
    await adminApprove(admin, T(2));
    await sleep(800);
    check("Firma hesabına (yetkili) bildirim + e-posta", !!one("select 1 x from Notification n join User u on u.id=n.userId where u.email=? and n.type='NEW_COMPLAINT'", R) && mailCount(R, "Firmanız hakkında yeni şikayet") === 1);
    check("Yeni iletişim e-postasına da gitti", mailCount(coMail2, "Hakkınızda şikayet var") === 1 && one("select status s from CompanyMailLog where complaintId=?", id2).s === "SENT");
    run(`INSERT INTO CompanyMailLog (id, companyId, complaintId, toEmail, status) VALUES ('fake${ts}', (SELECT id FROM Company WHERE name='${co1}'), 'fakecomplaint${ts}', '${coMail2}', 'SENT')`);
    id3 = await newComplaint(pa, co1, T(3));
    await adminApprove(admin, T(3));
    await sleep(800);
    check("Günlük üst sınır: fazla e-posta atlandı", one("select status s from CompanyMailLog where complaintId=?", id3).s === "SKIPPED_CAP" && mailCount(coMail2, "Hakkınızda şikayet var") === 1);
    run(`DELETE FROM CompanyMailLog WHERE id='fake${ts}'`);
    const unsub = await mailLink(coMail2, "/firma-bildirim-iptal", "Hakkınızda şikayet var");
    await anon.goto(`${BASE}/firma-bildirim-iptal?e=${encodeURIComponent(coMail2)}&t=bozuk`);
    check("Sahte çıkış linki reddediliyor", (await anon.getByText("Link geçersiz").count()) === 1);
    await anon.goto(path(unsub));
    await anon.getByRole("button", { name: "Evet, durdur" }).click();
    await anon.getByText("artık e-posta göndermeyeceğiz").waitFor();
    check("Adres çıkış listesine yazıldı", !!one("select 1 x from CompanyEmailOptOut where email=?", coMail2));
    id4 = await newComplaint(pa, co1, T(4));
    await adminApprove(admin, T(4));
    await sleep(800);
    check("Çıkış yapmış adrese ASLA e-posta gitmiyor", one("select status s from CompanyMailLog where complaintId=?", id4).s === "SKIPPED_OPTOUT" && mailCount(coMail2, "Hakkınızda şikayet var") === 1);
  });

  await step("Şikayet reddi: şikayetçiye bildirim + e-posta", async () => {
    run("DELETE FROM RateLimit");
    id5 = await newComplaint(pa, co1, T(5));
    await admin.goto(`${BASE}/admin`);
    const item = admin.getByTestId("pending-item").filter({ hasText: T(5) });
    await item.locator('input[name="reason"]').fill("Test reddi sebebi");
    await item.getByRole("button", { name: "Reddet" }).click();
    await admin.waitForLoadState("networkidle");
    await sleep(600);
    check("Ret bildirimi + e-posta", !!one("select 1 x from Notification n join User u on u.id=n.userId where u.email=? and n.type='COMPLAINT_REJECTED'", A) && mailCount(A, "Şikayetiniz yayınlanmadı") === 1);
    await pa.goto(`${BASE}/profil`);
    check("Profilde bildirimler listeleniyor", (await pa.getByTestId("notifications").getByText("Şikayetiniz yayında").count()) >= 1);
  });

  // ---------- Yorumlar ----------
  await step("Yorumlar: onay bekleyen, maskeleme, admin onayı, bildirim, sayaç, bildirme", async () => {
    await anon.goto(`${BASE}/sikayet/${id1}`);
    check("Girişsiz ziyaretçi yorum formu görmüyor", (await anon.getByTestId("comment-form").count()) === 0 && (await anon.getByText("Giriş yapın").count()) > 0);
    await pc.goto(`${BASE}/sikayet/${id1}`);
    await pc.fill('[data-testid="comment-form"] textarea[name="body"]', "Ben de aynı sorunu yaşadım, beni 0532 123 45 67 numarasından arayın.");
    await captcha(pc);
    await pc.locator('[data-testid="comment-form"] button[type="submit"]').click();
    await pc.getByText("Moderatör onayından sonra yayınlanacak").waitFor();
    const cm = one("select id, body, status from Comment where userId=(select id from User where email=?) order by createdAt desc", C);
    check("Yorum PENDING, telefon maskelendi", cm.status === "PENDING" && !cm.body.includes("0532 123"), cm.body);
    await pc.reload();
    check("Yorumcu kendi bekleyen yorumunu 'onay bekliyor' ile görüyor", (await pc.getByTestId("comment-pending").count()) === 1);
    await anon.reload();
    check("Başkaları bekleyen yorumu görmüyor", (await anon.getByTestId("comment").count()) === 0);
    await pa.goto(`${BASE}/sikayet/${id1}`);
    check("Şikayet sahibi de bekleyen yorumu görmüyor", (await pa.getByTestId("comment").count()) === 0);
    await admin.goto(`${BASE}/admin`);
    const pend = admin.getByTestId("pending-comment").filter({ hasText: "aynı sorunu yaşadım" });
    check("Admin onay bekleyen listesinde yorum var", (await pend.count()) === 1);
    await pend.getByRole("button", { name: /onayla/i }).click();
    await admin.waitForLoadState("networkidle");
    await sleep(700);
    check("Yorum onaylandı", one("select status s from Comment where id=?", cm.id).s === "APPROVED");
    check("Şikayetçiye yorum bildirimi + e-posta", !!one("select 1 x from Notification n join User u on u.id=n.userId where u.email=? and n.type='COMMENT_APPROVED'", A) && mailCount(A, "yorum yapıldı") === 1);
    await anon.reload();
    check("Onaylanan yorum herkese görünüyor", (await anon.getByTestId("comment").count()) === 1 && (await anon.getByTestId("comment-pending").count()) === 0);
    await anon.goto(`${BASE}/firma/${(one("select slug s from Company where name=?", co1)).s}`);
    check("Şikayet kartında yorum sayısı", (await anon.getByTestId("comment-count").first().innerText()).includes("yorum"));
    await anon.goto(`${BASE}/sikayet/${id1}`);
    await anon.locator("details").filter({ has: anon.locator('input[name="commentId"]') }).locator("summary").click();
    await anon.locator('form:has(input[name="commentId"]) select[name="reason"]').selectOption("Spam / reklam");
    await anon.locator('form:has(input[name="commentId"]) button[type="submit"]').click();
    await anon.getByText("Bildiriminiz alındı").first().waitFor();
    await admin.goto(`${BASE}/admin?sekme=bildirimler`);
    check("Yorum bildirimi adminde", (await admin.getByTestId("comment-report").count()) >= 1);
    await pa.goto(`${BASE}/sikayet/${id1}`);
    await pa.fill('[data-testid="comment-form"] textarea[name="body"]', "Şikayet sahibi olarak ek bilgi: kargo takip numarası yok.");
    await captcha(pa);
    await pa.locator('[data-testid="comment-form"] button[type="submit"]').click();
    await pa.getByText("Yorumunuz yayınlandı").waitFor();
    check("Şikayet sahibinin yorumu doğrudan APPROVED", one("select status s from Comment where userId=(select id from User where email=?)", A).s === "APPROVED");
  });

  await step("Yorum uzunluğu 'sınırsız' (20.000 teknik üst sınır) + hız sınırı", async () => {
    const send = async (txt: string) => {
      await pc.goto(`${BASE}/sikayet/${id2}`);
      await pc.evaluate(() => document.querySelector('[data-testid="comment-form"] textarea')!.removeAttribute("maxlength")); // sunucu üst sınırını sınamak için tarayıcı sınırını kaldır
      await pc.fill('[data-testid="comment-form"] textarea[name="body"]', txt);
      await captcha(pc);
      await pc.locator('[data-testid="comment-form"] button[type="submit"]').click();
    };
    await send("x".repeat(20001));
    await pc.getByText(/en fazla 20\.000 karakter/).waitFor();
    check("20.001 karakter reddedildi", true);
    await send(("Uzun yorum. ").repeat(1250));
    await pc.getByText("Moderatör onayından sonra").waitFor();
    check("15.000 karakterlik yorum kabul edildi (eski 1000 sınırı yok)", one("select length(body) l from Comment where complaintId=? and userId=(select id from User where email=?) order by createdAt desc", id2, C).l >= 14000);
    let blocked = 0;
    for (let i = 1; i <= 12 && !blocked; i++) {
      await send(`Hız sınırı deneme yorumu ${i}`);
      await pc.getByText(/Moderatör onayından sonra|Saatlik yorum sınırına/).waitFor();
      if (await pc.getByText("Saatlik yorum sınırına").count()) blocked = i;
    }
    check("Yorum hız sınırı devrede", blocked > 0 && blocked <= 10, `${blocked}. yorumda`);
  });

  // ---------- Oylar ----------
  await step("Beğen / beğenme: şikayet + yorum, geri alma, değiştirme, benzersiz kısıt, yetki, hız sınırı", async () => {
    run("DELETE FROM RateLimit");
    const box = (p: Page, type: string, id: string) => p.getByTestId(`vote-${type}-${id}`);
    await pc.goto(`${BASE}/sikayet/${id1}`);
    const vb = box(pc, "complaint", id1);
    await vb.getByTestId("like").click();
    await vb.locator('[data-testid="like"][aria-pressed="true"]').waitFor();
    check("Beğeni sayısı 1", (await vb.getByTestId("likes").innerText()) === "1");
    await pc.reload();
    check("Oy kalıcı (yenilemede işaretli)", (await box(pc, "complaint", id1).locator('[data-testid="like"][aria-pressed="true"]').count()) === 1);
    await vb.getByTestId("like").click();
    await vb.locator('[data-testid="like"][aria-pressed="false"]').waitFor();
    check("Tekrar tıklayınca oy kalkıyor (0)", (await vb.getByTestId("likes").innerText()) === "0" && one("select count(*) n from Vote where targetId=?", id1).n === 0);
    await vb.getByTestId("dislike").click();
    await vb.locator('[data-testid="dislike"][aria-pressed="true"]').waitFor();
    await vb.getByTestId("like").click();
    await vb.locator('[data-testid="like"][aria-pressed="true"]').waitFor();
    const row = all("select value from Vote where targetId=? and targetType='COMPLAINT'", id1);
    check("Beğenmeden beğeniye geçiş: tek satır, değer 1", row.length === 1 && row[0].value === 1 && (await vb.getByTestId("dislikes").innerText()) === "0");
    await anon.goto(`${BASE}/sikayet/${id1}`);
    check("Girişsiz ziyaretçi sayıları görüyor", (await box(anon, "complaint", id1).getByTestId("likes").innerText()) === "1");
    await box(anon, "complaint", id1).getByTestId("like").click();
    await anon.getByText("Oy vermek için giriş yapın").first().waitFor();
    check("Girişsiz oy verilemiyor", one("select count(*) n from Vote where targetId=?", id1).n === 1);
    const cid = one("select id from Comment where complaintId=? and status='APPROVED' and userId=(select id from User where email=?)", id1, C).id;
    await pa.goto(`${BASE}/sikayet/${id1}`);
    const cb = box(pa, "comment", cid);
    await cb.getByTestId("dislike").click();
    await cb.locator('[data-testid="dislike"][aria-pressed="true"]').waitFor();
    check("Yoruma oy verildi", one("select value v from Vote where targetId=? and targetType='COMMENT'", cid).v === -1);
    const pend = one("select id from Comment where status='PENDING' and complaintId=?", id2).id;
    const r404 = await pa.request.post(`${BASE}/api/vote`, { data: { type: "COMMENT", id: pend, value: 1 } });
    const r400 = await pa.request.post(`${BASE}/api/vote`, { data: { type: "COMPLAINT", id: id1, value: 5 } });
    const r401 = await anon.request.post(`${BASE}/api/vote`, { data: { type: "COMPLAINT", id: id1, value: 1 } });
    const rRej = await pa.request.post(`${BASE}/api/vote`, { data: { type: "COMPLAINT", id: id5, value: 1 } });
    check("Bekleyen yoruma / reddedilen şikayete oy yok (404), geçersiz değer 400, girişsiz 401", r404.status() === 404 && rRej.status() === 404 && r400.status() === 400 && r401.status() === 401, `${r404.status()}/${rRej.status()}/${r400.status()}/${r401.status()}`);
    let dup = false;
    try { run(`INSERT INTO Vote (id, userId, targetType, targetId, value) VALUES ('dupv${ts}', (SELECT id FROM User WHERE email='${C}'), 'COMPLAINT', '${id1}', -1)`); } catch { dup = true; }
    check("Benzersiz kısıt: aynı kullanıcı aynı öğeye ikinci oy satırı ekleyemez", dup);
    let limited = 0;
    for (let i = 1; i <= 130 && !limited; i++) {
      const r = await pa.request.post(`${BASE}/api/vote`, { data: { type: "COMPLAINT", id: id2, value: i % 2 ? 1 : -1 } });
      if (r.status() === 429) limited = i;
    }
    check("Oy hız sınırı (120/saat)", limited > 100 && limited <= 125, `${limited}. istekte`);
  });

  // ---------- İletişim + yardım ----------
  await step("Yardım sayfası + iletişim formu (D1 + admin + e-posta)", async () => {
    await anon.goto(`${BASE}/yardim`);
    const txt = await anon.locator("main").innerText();
    check("SSS: limitler + onay süreci + firma cevabı + içerik kaldırma", /5 fotoğraf/.test(txt) && /5 MB/.test(txt) && /1 video/.test(txt) && /50 MB/.test(txt) && /moderatör/i.test(txt) && /Firma yetkilisi/i.test(txt) && (await anon.locator('main a[href="/icerik-kaldirma"]').count()) > 0 && (await anon.getByTestId("faq-item").count()) >= 8);
    run("DELETE FROM RateLimit");
    await anon.goto(`${BASE}/iletisim`);
    await anon.fill('input[name="name"]', "Test Ziyaretçi");
    await anon.fill('input[name="email"]', `ziyaretci.${ts}@example.com`);
    await anon.fill('input[name="subject"]', `Test konusu ${ts}`);
    await anon.fill('textarea[name="message"]', "Merhaba, bu bir test mesajıdır; site hakkında bir sorum var, dönüş yaparsanız sevinirim.");
    await captcha(anon);
    await anon.click('main button[type="submit"]');
    await anon.getByTestId("contact-ok").waitFor();
    check("İletişim mesajı D1'e yazıldı", one("select status s from ContactMessage where email=?", `ziyaretci.${ts}@example.com`)?.s === "NEW");
    await sleep(600);
    check("Admin'e e-posta gitti", mailCount("ifsadolandiricisayfalar@gmail.com", `Test konusu ${ts}`) === 1);
    await admin.goto(`${BASE}/admin?sekme=iletisim`);
    check("Admin panelde görünüyor", (await admin.getByTestId("contact-item").filter({ hasText: `Test konusu ${ts}` }).count()) === 1);
    await anon.goto(`${BASE}/iletisim`);
    await anon.fill('input[name="name"]', "Bot"); await anon.fill('input[name="email"]', `bot.${ts}@example.com`);
    await anon.fill('input[name="subject"]', "Bot konusu"); await anon.fill('textarea[name="message"]', "Bu mesaj bir bot tarafından gönderildi, en az yirmi karakter.");
    await anon.evaluate(() => { (document.querySelector('input[name="website"]') as HTMLInputElement).value = "http://spam.example"; });
    await captcha(anon); await anon.click('main button[type="submit"]');
    await anon.getByTestId("contact-ok").waitFor();
    check("Bal küpü dolu mesaj kaydedilmedi", !one("select 1 x from ContactMessage where email=?", `bot.${ts}@example.com`));
  });

  await step("Bildirim tercihi: e-postadaki link + profil anahtarı", async () => {
    const link = await mailLink(A, "/bildirim-tercihi", "Şikayetiniz yayında");
    await anon.goto(`${BASE}/bildirim-tercihi?u=${new URL(link).searchParams.get("u")}&t=bozuk`);
    check("Sahte tercih linki geçersiz", (await anon.getByText("Link geçersiz").count()) === 1);
    await anon.goto(path(link));
    await anon.getByRole("button", { name: "Evet, durdur" }).click();
    await anon.getByText("E-posta bildirimleri kapatıldı").waitFor();
    check("E-posta bildirimi kapandı", one("select notifyEmail n from User where email=?", A).n === 0);
    await pa.goto(`${BASE}/profil`);
    check("Profil anahtarı kapalı gösteriyor", !(await pa.locator('[data-testid="notify-pref"] input[type=checkbox]').isChecked()));
    await pa.locator('[data-testid="notify-pref"] input[type=checkbox]').check();
    await pa.locator('[data-testid="notify-pref"] button').click();
    await pa.getByText("Tercihiniz kaydedildi").waitFor();
    check("Profilden yeniden açıldı", one("select notifyEmail n from User where email=?", A).n === 1);
    await pa.locator('[data-testid="notify-pref"] input[type=checkbox]').uncheck();
    await pa.locator('[data-testid="notify-pref"] button').click();
    await pa.getByText("Tercihiniz kaydedildi").waitFor();
    const before = mailBlocks(A).length;
    run("DELETE FROM RateLimit");
    const id6 = await newComplaint(pa, co1, T(6));
    await adminApprove(admin, T(6));
    await sleep(800);
    check("Tercih kapalıyken: sitede bildirim var, e-posta yok", !!one("select 1 x from Notification n where n.link=?", `/sikayet/${id6}`) && mailBlocks(A).length === before);
  });

  await step("Ana sayfa (ham D1) yorum sayısını gösteriyor", async () => {
    await anon.goto(`${BASE}/`);
    check("Ana sayfada kart + yorum sayısı", (await anon.getByText(co1).count()) > 0 && (await anon.getByTestId("comment-count").count()) > 0);
  });

  await browser.close();
  console.log(consoleErrors.length ? `\nTarayıcı konsol hataları:\n${consoleErrors.join("\n")}` : "\nTarayıcı konsol hatası yok.");
  const failed = results.filter((r) => !r[1]);
  console.log(`\n${results.length - failed.length}/${results.length} kontrol başarılı`);
  process.exit(failed.length ? 1 : 0);
}
main();
