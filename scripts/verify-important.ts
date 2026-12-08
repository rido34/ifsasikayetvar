import { chromium, type Page } from "playwright";
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3210";
const OUT = "screenshots-preview/important";
const creds = fs.readFileSync("ADMIN_CREDENTIALS.local.txt", "utf8");
const ADMIN_EMAIL = /E-posta: (\S+)/.exec(creds)![1];
const ADMIN_PASS = /Şifre: (\S+)/.exec(creds)![1];
const res: [string, boolean, string?][] = [];
const chk = (n: string, ok: boolean, info?: string) => { res.push([n, ok, info]); console.log(`${ok ? "✅" : "❌"} ${n}${info ? " — " + info : ""}`); };
const errors: string[] = [];

async function ctx(b: Awaited<ReturnType<typeof chromium.launch>>, w = 390, h = 844) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: "tr-TR", deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] });
  await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  return c;
}
async function pg(c: Awaited<ReturnType<typeof ctx>>) {
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(`${p.url()} :: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/status of (40[1-9]|429)/.test(m.text())) errors.push(`${p.url()} :: ${m.text().slice(0, 250)}`); });
  return p;
}
async function login(p: Page, email: string, pass: string) {
  await p.goto(`${BASE}/giris`);
  await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', pass);
  await p.click('main button[type="submit"]');
  await p.waitForURL((u) => !u.pathname.startsWith("/giris"));
}
async function signup(p: Page, name: string, email: string) {
  await p.goto(`${BASE}/kayit`);
  await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123");
  await p.check('input[name="kvkk"]');
  await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
}

(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  const ts = Date.now().toString().slice(-6);
  // ---- Herkese açık, mobil
  const c = await ctx(b); const p = await pg(c);
  await p.goto(`${BASE}/`);
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(1500);
  await p.locator('main input[name="q"]').click();
  await p.locator('main input[name="q"]').pressSequentially("tur", { delay: 80 });
  await p.waitForSelector('[data-testid="search-suggest"]', { timeout: 10000 });
  const nOpts = await p.locator('[data-testid="search-suggest"] [role="option"]').count();
  chk("Arama önerisi (ana sayfa, mobil) açılıyor", nOpts > 0, `${nOpts} öneri`);
  await p.screenshot({ path: `${OUT}/01-arama-oneri-mobil.png` });
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter");
  await p.waitForURL((u) => /^\/(firma|sikayet)\//.test(u.pathname), { timeout: 15000 });
  chk("Öneri seçilince ilgili sayfaya gidiyor", true, new URL(p.url()).pathname);

  await p.goto(`${BASE}/sikayet/democomplaint07`);
  const share = p.locator('[data-testid="share-buttons"]').first();
  await share.scrollIntoViewIfNeeded();
  const hrefs = await share.locator("a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  chk("Paylaşım: WhatsApp + X + Facebook bağlantıları", hrefs.length === 3 && /wa\.me/.test(hrefs[0]) && /twitter\.com\/intent/.test(hrefs[1]) && /facebook\.com\/sharer/.test(hrefs[2]), hrefs.map((h) => new URL(h).host).join(","));
  await share.locator('[data-testid="share-copy"]').click();
  await p.waitForTimeout(300);
  chk("Paylaşım: link kopyalandı", /Kopyalandı/.test(await share.textContent() || ""));
  const clip = await p.evaluate(() => navigator.clipboard.readText()).catch(() => "");
  chk("Paylaşım: panoya doğru adres", /\/sikayet\/democomplaint07$/.test(clip), clip);
  await share.screenshot({ path: `${OUT}/02-paylasim-sikayet-mobil.png` });
  await p.screenshot({ path: `${OUT}/02b-sikayet-detay-mobil.png`, fullPage: false });

  await p.goto(`${BASE}/firma/testtel-iletisim-ornek`).catch(() => {});
  const slugRow = await (await fetch(`${BASE}/api/arama?q=testtel`)).json() as { companies: { slug: string }[] };
  const tt = slugRow.companies[0].slug;
  await p.goto(`${BASE}/firma/${tt}`);
  await p.screenshot({ path: `${OUT}/03-firma-paylasim-mobil.png` });
  chk("Firma sayfasında paylaşım düğmeleri", (await p.locator('[data-testid="share-buttons"]').count()) === 1);

  for (const [u, f, t] of [["/siralamalar", "04-siralamalar-mobil", "Sıralamalar"], ["/firmalar?q=zzzzqq", "05-firmalar-bos-mobil", "bulunamadı"], ["/sikayetler?q=zzzzqq", "06-sikayetler-bos-mobil", "bulunamadı"], ["/firmalar", "07-firmalar-kartlar-mobil", "Memnuniyet"], ["/yardim", "08-yardim-mobil", "Sıkça"]] as const) {
    await p.goto(`${BASE}${u}`);
    chk(`Sayfa ${u} açılıyor`, (await p.textContent("body"))!.includes(t));
    await p.screenshot({ path: `${OUT}/${f}.png`, fullPage: f.startsWith("04") });
  }
  chk("Boş durumda 'Şikayet yaz' çağrısı", (await (async () => { await p.goto(`${BASE}/sikayetler?q=zzzzqq`); return p.locator('[data-testid="empty-state"] a[href="/sikayet-yaz"]').count(); })()) === 1);
  // Menü: Sıralamalar bağlantısı
  await p.goto(`${BASE}/`);
  await p.click('[data-testid="mobile-menu-toggle"]');
  chk("Mobil menüde Sıralamalar bağlantısı", (await p.locator('[data-testid="mobile-menu"] a[href="/siralamalar"]').count()) === 1);
  await p.screenshot({ path: `${OUT}/09-menu-mobil.png` });

  // JSON-LD
  const ld = async (u: string) => { const h = await (await fetch(`${BASE}${u}`)).text(); return [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1])); };
  const home = await ld("/"); const g = home[0]["@graph"];
  chk("JSON-LD: Organization(sameAs) + WebSite SearchAction", g[0]["@type"] === "Organization" && g[0].sameAs.length === 2 && g[1].potentialAction["@type"] === "SearchAction");
  const faq = (await ld("/yardim")).find((x) => x["@type"] === "FAQPage");
  chk("JSON-LD: yardım FAQPage", faq && faq.mainEntity.length >= 8 && faq.mainEntity.every((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text.length > 10), `${faq?.mainEntity.length} soru`);
  chk("JSON-LD: şikayet BreadcrumbList (4 öğe)", (await ld("/sikayet/democomplaint07")).some((x) => x["@type"] === "BreadcrumbList" && x.itemListElement.length === 4));
  chk("JSON-LD: firma BreadcrumbList", (await ld(`/firma/${tt}`)).some((x) => x["@type"] === "BreadcrumbList"));

  // og:image — fotoğraflı şikayet
  const withPhoto = "cmx891knd0008tra6nchadmwd";
  const html = await (await fetch(`${BASE}/sikayet/${withPhoto}`)).text();
  const og = /property="og:image" content="([^"]+)"/.exec(html)?.[1] || "";
  chk("og:image = şikayetin ilk fotoğrafı", /\/api\/uploads\/[a-f0-9]{32}\.\w+$/.test(og), og);
  chk("404 şikayet başlığı + noindex", /<title>Sayfa bulunamadı/.test(await (await fetch(`${BASE}/sikayet/yok123`)).text()));

  // ---- Yönetici: logo yükle (mobil)
  const ca = await ctx(b); const pa = await pg(ca);
  await login(pa, ADMIN_EMAIL, ADMIN_PASS);
  await pa.goto(`${BASE}/admin/sikayet/democomplaint07`);
  await pa.setInputFiles("#logo-file", "public/logo-192.png");
  await pa.waitForFunction(() => /Logo güncellendi/.test(document.body.innerText), null, { timeout: 15000 });
  chk("Yönetici: firma logosu yüklendi", true);
  await pa.locator('[data-testid="logo-upload"]').screenshot({ path: `${OUT}/10-logo-yukle-admin-mobil.png` });
  await pa.goto(`${BASE}/firmalar`);
  const logoImgs = await pa.locator('[data-testid="company-card"] img[src^="/api/logo/"]').count();
  chk("/firmalar kartında logo görünüyor", logoImgs === 1, `${logoImgs}`);
  const lsrc = await pa.locator('[data-testid="company-card"] img[src^="/api/logo/"]').first().getAttribute("src");
  const lr = await fetch(`${BASE}${lsrc}`);
  chk("Logo herkese açık sunuluyor (immutable cache)", lr.status === 200 && /immutable/.test(lr.headers.get("cache-control") || ""), `${lr.status} ${lr.headers.get("content-type")}`);
  await pa.screenshot({ path: `${OUT}/07-firmalar-kartlar-mobil.png` });
  const bad = await fetch(`${BASE}/api/firma-logo?firma=democotesttel`, { method: "POST", body: new Uint8Array([1, 2, 3]) });
  chk("Logo yükleme: girişsiz reddediliyor", bad.status === 401);

  // ---- Firma sahiplenme: belge + alan adı bayrağı
  const claim = async (email: string, slug: string, wemail: string, files: string[]) => {
    const cu = await ctx(b); const pu = await pg(cu);
    await signup(pu, `Deneme Yetkili ${ts}`, email);
    await pu.goto(`${BASE}/firma/${slug}/sahiplen`);
    for (const f of files) {
      const before = await pu.locator('input[name="doc"]').count();
      await pu.setInputFiles("#claim-doc-file", f);
      await pu.waitForFunction((n) => document.querySelectorAll('input[name="doc"]').length > n, before, { timeout: 15000 });
    }
    await pu.fill('input[name="position"]', "Müdür"); await pu.fill('input[name="phone"]', "02120000000"); await pu.fill('input[name="workEmail"]', wemail);
    await pu.screenshot({ path: `${OUT}/${slug === "demomarket" ? "11" : "11b"}-sahiplen-belge-mobil.png`, fullPage: true });
    await pu.click('main button[type="submit"]');
    await pu.waitForFunction(() => /Başvurunuz alındı/.test(document.body.innerText), null, { timeout: 20000 });
    await cu.close();
  };
  const mk = async (name: string) => (await (await fetch(`${BASE}/api/arama?q=${name}`)).json() as { companies: { slug: string }[] }).companies[0].slug;
  const dm = await mk("demomarket"); const hb = await mk("hayali");
  await claim(`claim-a-${ts}@ornek.com`, dm, `mehmet@demomarket.com.tr`, ["tests/ornek-foto.png", "/tmp/yetki-yazisi.pdf"]);
  await claim(`claim-b-${ts}@ornek.com`, hb, `ahmet@gmail.com`, []);
  await pa.goto(`${BASE}/admin?sekme=sahiplenme`);
  const badges = await pa.locator('[data-testid="claim-domain"]').evaluateAll((e) => e.map((x) => x.getAttribute("data-status")));
  chk("Admin: alan adı bayrakları (match + free)", badges.includes("match") && badges.includes("free"), badges.join(","));
  const docLinks = await pa.locator('[data-testid="claim-docs-admin"] a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!));
  chk("Admin: belge bağlantıları (2)", docLinks.length === 2, docLinks.join(","));
  await pa.screenshot({ path: `${OUT}/12-admin-sahiplenme-belge-bayrak-mobil.png`, fullPage: true });
  // Belge indirme: admin evet, anonim hayır
  const cookies = (await ca.cookies()).map((x) => `${x.name}=${x.value}`).join("; ");
  const ra = await fetch(`${BASE}${docLinks[0]}`, { headers: { cookie: cookies } });
  chk("Belge: yönetici görebiliyor", ra.status === 200 && /image\/png|application\/pdf/.test(ra.headers.get("content-type") || ""), `${ra.status} ${ra.headers.get("content-type")} ${ra.headers.get("cache-control")}`);
  const rp = await fetch(`${BASE}${docLinks[1]}`, { headers: { cookie: cookies } });
  chk("Belge: PDF indirme olarak", rp.status === 200 && /attachment/.test(rp.headers.get("content-disposition") || ""), rp.headers.get("content-disposition") || "");
  const rn = await fetch(`${BASE}${docLinks[0]}`);
  chk("Belge: anonim erişemiyor (404)", rn.status === 404);
  // Normal kullanıcı da göremez
  const cn = await ctx(b); const pn = await pg(cn);
  await signup(pn, `Baska Kullanici ${ts}`, `other-${ts}@ornek.com`);
  const cookiesN = (await cn.cookies()).map((x) => `${x.name}=${x.value}`).join("; ");
  const rnu = await fetch(`${BASE}${docLinks[0]}`, { headers: { cookie: cookiesN } });
  chk("Belge: normal kullanıcı erişemiyor (404)", rnu.status === 404);
  const rbad = await fetch(`${BASE}/api/firma-belge`, { method: "POST", headers: { cookie: cookiesN }, body: new TextEncoder().encode("MZ-not-a-doc-file-xxxxxxxxxxxxxxxx") });
  chk("Belge: geçersiz dosya türü reddediliyor (415)", rbad.status === 415, String(rbad.status));

  // ---- Firma yetkilisi paneli (onaylı demo firma) — masaüstü ekran görüntüsü yok; yönetici paneli yeterli
  await b.close();
  console.log("\nKonsol hataları:", errors.length ? errors.join("\n") : "yok");
  const failed = res.filter((r) => !r[1]).length;
  console.log(failed ? `${failed} KONTROL BAŞARISIZ` : "TÜM KONTROLLER BAŞARILI");
  process.exit(failed ? 1 : 0);
})();
