// Çıkış: masaüstü başlık, mobil menü, /profil ve JavaScript kapalıyken POST /api/cikis.
// Çalıştırma: APP_URL=http://localhost:3210 npm run test:e2e:logout
// Canlı: LIVE_URL=https://sikayethatti.sikayethatti.workers.dev npm run test:e2e:logout
import { chromium, devices, type Browser, type BrowserContext, type Page } from "playwright";

const BASE = process.env.LIVE_URL || process.env.APP_URL || "http://localhost:3210";
const ts = Date.now().toString().slice(-6);
const email = `logout-e2e-${ts}@example.com`;
const password = "TestSifre123";
const results: [string, boolean, string?][] = [];

function check(name: string, ok: boolean, info?: string) {
  results.push([name, ok, info]);
  console.log(`${ok ? "✅" : "❌"} ${name}${info ? " — " + info : ""}`);
}

async function step(name: string, fn: () => Promise<void>) {
  try { await fn(); } catch (e) { check(name, false, (e as Error).message.split("\n")[0]); }
}

async function captcha(p: Page) {
  if (await p.locator('input[name="cf-turnstile-response"]').count())
    await p.waitForFunction(() => !!(document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement)?.value, null, { timeout: 30000 });
}

function sessionCookies(ctx: BrowserContext) {
  return ctx.cookies().then((all) => all.filter((c) => c.name === "sh_session" || c.name.startsWith("sh_session.")));
}

async function assertLoggedOut(p: Page, ctx: BrowserContext, where: string, mobile = false) {
  await p.waitForURL((u) => u.pathname === "/", { timeout: 20000 });
  const cookies = await sessionCookies(ctx);
  const stillOn = cookies.some((c) => (c.value || "").length > 0);
  check(`${where}: ana sayfaya döndü`, new URL(p.url()).pathname === "/", p.url());
  check(`${where}: oturum çerezi silindi`, !stillOn, stillOn ? `çerez sayısı ${cookies.length}` : "");
  let giris = 0;
  let cikisVisible = false;
  if (mobile) {
    await p.getByTestId("mobile-menu-toggle").click();
    const menu = p.getByTestId("mobile-menu");
    await menu.waitFor({ state: "visible" });
    giris = await menu.getByRole("link", { name: "Giriş Yap" }).count();
    cikisVisible = await menu.getByTestId("logout").isVisible().catch(() => false);
  } else {
    giris = await p.getByRole("link", { name: "Giriş Yap" }).count();
    cikisVisible = await p.getByTestId("logout").isVisible().catch(() => false);
  }
  check(`${where}: 'Giriş Yap' görünüyor, 'Çıkış' gizli`, giris >= 1 && !cikisVisible, `giris=${giris} cikisVisible=${cikisVisible}`);
}

async function signup(p: Page) {
  await p.goto(`${BASE}/kayit`);
  await p.fill('input[name="name"]', "Çıkış Test");
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', password);
  await p.check('input[name="kvkk"]');
  await captcha(p);
  await p.click('button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname), { timeout: 45000 });
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
  if (p.url().includes("/dogrula-bekleniyor")) throw new Error("E-posta doğrulaması açık; bu test doğrulamasız kayıt bekler");
}

async function login(p: Page) {
  await p.goto(`${BASE}/giris`);
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', password);
  await captcha(p);
  await p.click('button[type="submit"]');
  await p.waitForURL((u) => !u.pathname.startsWith("/giris"), { timeout: 30000 });
}

async function newCtx(browser: Browser, opts: { mobile?: boolean; javaScriptEnabled?: boolean } = {}) {
  const device = opts.mobile ? { ...devices["iPhone 14"], locale: "tr-TR" } : { viewport: { width: 1366, height: 900 }, locale: "tr-TR" };
  const ctx = await browser.newContext({ ...device, javaScriptEnabled: opts.javaScriptEnabled ?? true });
  await ctx.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  const p = await ctx.newPage();
  return { ctx, p };
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });

  await step("Masaüstü: kayıt + başlıktan çıkış", async () => {
    const { ctx, p } = await newCtx(browser);
    await signup(p);
    check("Kayıt sonrası oturum çerezi var", (await sessionCookies(ctx)).some((c) => c.value.length > 0));
    const btn = p.getByTestId("desktop-nav").getByTestId("logout");
    await btn.waitFor({ state: "visible" });
    await btn.click();
    await assertLoggedOut(p, ctx, "Masaüstü başlık");
    await ctx.close();
  });

  await step("Masaüstü: /profil'deki Çıkış", async () => {
    const { ctx, p } = await newCtx(browser);
    await login(p);
    await p.goto(`${BASE}/profil`);
    await p.waitForURL("**/profil");
    const pageBtn = p.locator("main").getByTestId("logout");
    await pageBtn.waitFor({ state: "visible" });
    await pageBtn.click();
    await assertLoggedOut(p, ctx, "/profil");
    await ctx.close();
  });

  await step("Mobil (iPhone): hamburger menüden çıkış", async () => {
    const { ctx, p } = await newCtx(browser, { mobile: true });
    await login(p);
    await p.goto(`${BASE}/profil`);
    await p.getByTestId("mobile-menu-toggle").click();
    const menu = p.getByTestId("mobile-menu");
    await menu.waitFor({ state: "visible" });
    await menu.getByTestId("logout").click();
    await assertLoggedOut(p, ctx, "Mobil menü", true);
    await ctx.close();
  });

  await step("JavaScript kapalı: POST /api/cikis formu", async () => {
    const withJs = await newCtx(browser);
    await login(withJs.p);
    const jar = (await withJs.ctx.cookies()).filter((c) => c.name === "sh_session" || c.name === "cerez_onay" || c.name.startsWith("sh_session."));
    await withJs.ctx.close();
    const noJs = await newCtx(browser, { javaScriptEnabled: false });
    await noJs.ctx.addCookies(jar);
    await noJs.p.goto(`${BASE}/profil`);
    check("JS kapalıyken /profil açıldı", new URL(noJs.p.url()).pathname === "/profil");
    const btn = noJs.p.getByTestId("desktop-nav").getByTestId("logout");
    // JS yok: tarayıcının kendi form POST + 303 yönlendirmesi
    await Promise.all([
      noJs.p.waitForURL((u) => u.pathname === "/", { timeout: 20000 }),
      btn.click(),
    ]);
    await assertLoggedOut(noJs.p, noJs.ctx, "JS kapalı");
    await noJs.ctx.close();
  });

  await browser.close();
  const failed = results.filter((r) => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} geçti. TEST_EMAIL=${email}`);
  if (failed) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
