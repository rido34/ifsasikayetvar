// Canlı site duman testi (yalnızca okuma/yazma yapar, sonra test kaydı elle silinmelidir).
// Çalıştırma: LIVE_URL=https://... npx tsx tests/live-smoke.ts   (admin şifresi ADMIN_CREDENTIALS.txt'den okunur, yazdırılmaz)
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.LIVE_URL!;
const creds = fs.readFileSync("ADMIN_CREDENTIALS.txt", "utf8");
const adminPass = creds.match(/Şifre: (.+)/)![1].trim();
const adminEmail = creds.match(/E-posta: (.+)/)![1].trim();
const ts = Date.now().toString().slice(-6);
const userEmail = `canli-test-${ts}@example.com`;
const company = `ZZ Canlı Test Firması ${ts}`;
const title = `Canlı test şikayeti ${ts}: kargo gelmedi`;
const ok = (n: string, v: boolean, i = "") => console.log(`${v ? "✅" : "❌"} ${n}${i ? " — " + i : ""}`);

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const mk = async () => { const c = await b.newContext({ locale: "tr-TR" }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c.newPage(); };
  const anon = await mk(), user = await mk(), admin = await mk();
  for (const p of [anon, user, admin]) p.on("response", (r) => { if (r.status() >= 500) console.log(`   !! HTTP ${r.status()} ${r.url()}`); });

  let r = await anon.goto(BASE); ok("Ana sayfa", r!.status() === 200, `HTTP ${r!.status()}`);
  for (const u of ["/sikayetler", "/firmalar", "/giris", "/yasal/kvkk"]) { r = await anon.goto(BASE + u); ok(`GET ${u}`, r!.status() === 200, `HTTP ${r!.status()}`); }
  const up = await anon.request.get(`${BASE}/api/uploads/${"a".repeat(32)}.png`); ok("/api/uploads 404 (yükleme kapalı)", up.status() === 404);

  // Admin girişi
  let t = Date.now();
  await admin.goto(`${BASE}/giris`);
  await admin.fill('input[name="email"]', adminEmail); await admin.fill('input[name="password"]', adminPass);
  await admin.click('main button[type="submit"]');
  await admin.waitForURL((u) => !u.pathname.startsWith("/giris"), { timeout: 30000 }).catch(() => {});
  const html = await admin.content();
  ok("Admin girişi", admin.url().includes("/admin") && html.includes("Yönetim"), `${Date.now() - t} ms, ${new URL(admin.url()).pathname}`);
  ok("1102 / CPU hatası yok (giriş)", !/1102|exceeded|Worker threw/i.test(html));

  // Kayıt
  t = Date.now();
  await user.goto(`${BASE}/kayit`);
  await user.fill('input[name="name"]', "Canlı Test"); await user.fill('input[name="email"]', userEmail);
  await user.fill('input[name="password"]', "TestSifre123"); await user.check('input[name="kvkk"]');
  await user.click('main button[type="submit"]');
  await user.waitForURL("**/profil", { timeout: 30000 }).catch(() => {});
  const uh = await user.content();
  ok("Kayıt (doğrulama kapalı → otomatik giriş)", user.url().includes("/profil"), `${Date.now() - t} ms`);
  ok("1102 / CPU hatası yok (kayıt)", !/1102|exceeded|Worker threw/i.test(uh));

  // Fotoğraflı değil, şikayet
  await user.goto(`${BASE}/sikayet-yaz`);
  ok("Fotoğraf alanı gizli", (await user.locator('input[name="photo"]').count()) === 0);
  await user.fill('[data-testid="company-search"]', company);
  await user.getByText("yeni firma olarak eklenecek").waitFor();
  await user.selectOption('select[name="categoryId"]', { index: 1 });
  await user.fill('input[name="title"]', title);
  await user.fill('textarea[name="body"]', "Bu bir otomatik canlı test kaydıdır, silinecek. Siparişim gelmedi, 0532 123 45 67 numarasından aranabilirim.");
  await user.check('input[name="terms"]');
  await user.click('main button[type="submit"]');
  await user.waitForURL("**/profil?yeni=*", { timeout: 30000 }).catch(() => {});
  const id = new URL(user.url()).searchParams.get("yeni");
  ok("Şikayet gönderildi (fotoğrafsız)", !!id, id ?? user.url());
  r = await anon.goto(`${BASE}/sikayet/${id}`); ok("Onaysız şikayet herkese kapalı", r!.status() === 404, `HTTP ${r!.status()}`);

  // Admin onayı
  await admin.goto(`${BASE}/admin?sekme=bekleyen`);
  const item = admin.getByTestId("pending-item").filter({ hasText: title });
  await item.waitFor({ timeout: 20000 });
  await item.getByRole("button", { name: /Onayla/ }).click();
  await admin.waitForLoadState("networkidle");
  r = await anon.goto(`${BASE}/sikayet/${id}`);
  const ah = await anon.content();
  ok("Onaydan sonra herkese açık", r!.status() === 200 && ah.includes("Canlı test şikayeti") && ah.includes("05** *** ** 67"), `HTTP ${r!.status()}, telefon maskeli`);
  await anon.goto(BASE); ok("Ana sayfada görünüyor", (await anon.content()).includes(title));
  await anon.goto(`${BASE}/sikayetler?q=${encodeURIComponent("CANLI TEST ŞİKAYETİ " + ts)}`); ok("Türkçe duyarsız arama", (await anon.content()).includes(title));
  console.log(`TEST_EMAIL=${userEmail} TEST_COMPANY=${company} COMPLAINT=${id}`);
  await b.close();
})();
