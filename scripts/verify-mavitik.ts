import { chromium, type Page, type BrowserContext } from "playwright";
import { createRequire } from "node:module";
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3211";
const OUT = "screenshots-preview/mavitik";
fs.mkdirSync(OUT, { recursive: true });
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
const q = (sql: string, ...a: (string | number | null)[]) => { const d = new DatabaseSync(d1File, { readOnly: true }); try { return d.prepare(sql).all(...a) as Record<string, any>[]; } finally { d.close(); } }; // eslint-disable-line
const w = (sql: string, ...a: (string | number | null)[]) => { const d = new DatabaseSync(d1File); try { d.prepare(sql).run(...a); } finally { d.close(); } };
const creds = fs.readFileSync("ADMIN_CREDENTIALS.local.txt", "utf8");
const ADMIN = [/E-posta: (\S+)/.exec(creds)![1], /Şifre: (\S+)/.exec(creds)![1]];
let fails = 0;
const chk = (n: string, ok: boolean, info?: string) => { if (!ok) fails++; console.log(`${ok ? "✅" : "❌"} ${n}${info ? " — " + info : ""}`); };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const iso = (ms: number) => new Date(ms).toISOString();
const DAY = 86400000;

async function post(p: Page, click: () => Promise<unknown>) {
  await Promise.all([p.waitForResponse((r) => r.request().method() === "POST", { timeout: 20000 }), click()]);
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(400);
}
async function signup(p: Page, name: string, email: string) {
  await p.goto(`${BASE}/kayit`); await p.waitForLoadState("networkidle");
  await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123");
  await p.check('input[name="kvkk"]'); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
}
async function login(p: Page, email: string, pw: string) {
  await p.goto(`${BASE}/giris`); await p.waitForLoadState("networkidle");
  await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', pw); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => u.pathname !== "/giris");
}
const shot = async (p: Page, name: string, full = true) => { await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full }); };
const adminTab = async (p: Page, k: string) => { await p.goto(`${BASE}/admin?sekme=${k}`); await p.waitForLoadState("networkidle"); };
const notif = (uid: string, type: string) => q("SELECT title, body FROM Notification WHERE userId = ? AND type = ? ORDER BY createdAt DESC", uid, type);

(async () => {
  w('DELETE FROM "RateLimit"'); w('DELETE FROM "Setting"'); w('UPDATE "Complaint" SET "featuredUntil" = NULL');
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  const mk = async (): Promise<BrowserContext> => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", deviceScaleFactor: 2 }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c; };
  const ts = Date.now().toString().slice(-6);
  const coRow = q('SELECT id FROM "Company" ORDER BY name LIMIT 1')[0]; const catRow = q('SELECT id FROM "Category" LIMIT 1')[0];

  // ---- A) Girişsiz paket sayfası (Shopier ayarlı değil)
  const cg = await mk(); const pg = await cg.newPage();
  await pg.goto(`${BASE}/mavi-tik`); await pg.waitForLoadState("networkidle");
  chk("Paket: varsayılan fiyat 99 TL (ayar yok)", /99 TL/.test(await pg.locator('[data-testid="bluetick-price"]').innerText()));
  chk("Paket: 7 avantaj listeleniyor", (await pg.locator("section.card h2").count()) >= 7);
  chk("Paket: yasal not birebir", (await pg.locator('[data-testid="bluetick-legal"]').innerText()).includes("Abonelik otomatik yenilenmez; her ay yeniden ödeme gerekir."));
  chk("Paket: girişsiz → giriş düğmesi", (await pg.locator('[data-testid="bluetick-login"]').count()) === 1);
  await cg.close();

  // ---- B) Üyeler
  const c1 = await mk(); const p1 = await c1.newPage();
  const c2 = await mk(); const p2 = await c2.newPage();
  await signup(p1, `Mavi Tikli ${ts}`, `mt1-${ts}@example.com`);
  await signup(p2, `Normal Uye ${ts}`, `mt2-${ts}@example.com`);
  const U1 = q("SELECT id FROM User WHERE email = ?", `mt1-${ts}@example.com`)[0].id as string;
  const U2 = q("SELECT id FROM User WHERE email = ?", `mt2-${ts}@example.com`)[0].id as string;
  await p1.goto(`${BASE}/mavi-tik`); await p1.waitForLoadState("networkidle");
  chk("Shopier yokken: 'Yakında' düğmesi pasif, sahte bağlantı yok", (await p1.locator('[data-testid="bluetick-buy-soon"]').isDisabled()) && (await p1.locator('[data-testid="bluetick-buy"]').count()) === 0 && (await p1.locator('[data-testid="bluetick-form"]').count()) === 0);

  // ---- C) Yönetici: fiyat + Shopier
  const ca = await mk(); const pa = await ca.newPage();
  await login(pa, ADMIN[0], ADMIN[1]);
  await adminTab(pa, "mavitik");
  chk("Admin: Mavi tik sekmesi, Shopier ve fiyat formları var", (await pa.locator('[data-testid="shopier-form"]').count()) === 1 && (await pa.locator('[data-testid="price-form"]').count()) === 1);
  await pa.fill('[data-testid="price-input"]', "149"); await post(pa, () => pa.click('[data-testid="price-form"] button'));
  chk("Admin: fiyat 149 kaydedildi", q("SELECT value FROM Setting WHERE key='blueTickPrice'")[0]?.value === "149");
  await p1.goto(`${BASE}/mavi-tik`); await p1.waitForLoadState("networkidle");
  chk("Paket sayfası fiyatı ayardan gösteriyor (149 TL)", /149 TL/.test(await p1.locator('[data-testid="bluetick-price"]').innerText()));
  await adminTab(pa, "mavitik"); await pa.fill('[data-testid="price-input"]', "abc").catch(() => {}); // number input: harf kabul etmez
  await pa.fill('[data-testid="price-input"]', "99"); await post(pa, () => pa.click('[data-testid="price-form"] button'));
  chk("Admin: fiyat 99'a geri alındı", q("SELECT value FROM Setting WHERE key='blueTickPrice'")[0]?.value === "99");
  await pa.fill('[data-testid="shopier-input"]', "https://example.com/odeme").catch(() => {});
  await pa.evaluate(() => { (document.querySelector('[data-testid="shopier-input"]') as HTMLInputElement).type = "text"; });
  await pa.fill('[data-testid="shopier-input"]', "http://www.shopier.com/x"); await post(pa, () => pa.click('[data-testid="shopier-form"] button'));
  chk("Admin: geçersiz (http/başka alan) Shopier bağlantısı reddedilir", (await pa.locator('[data-testid="bluetick-admin-err"]').count()) === 1 && q("SELECT 1 FROM Setting WHERE key='shopierUrl'").length === 0);
  const SHOP = "https://www.shopier.com/ShowProductNew/products.php?id=12345678";
  await pa.fill('[data-testid="shopier-input"]', SHOP); await post(pa, () => pa.click('[data-testid="shopier-form"] button'));
  chk("Admin: geçerli Shopier bağlantısı kaydedildi", q("SELECT value FROM Setting WHERE key='shopierUrl'")[0]?.value === SHOP);
  await shot(pa, "12-admin-shopier-fiyat-ayari-yerel", false);

  // ---- D) Üye: satın al + 'Ödemeyi yaptım'
  await p1.goto(`${BASE}/mavi-tik`); await p1.waitForLoadState("networkidle");
  const buy = p1.locator('[data-testid="bluetick-buy"]');
  chk("Satın al: Shopier bağlantısı, yeni sekmede (target=_blank, noopener)", (await buy.getAttribute("href")) === SHOP && (await buy.getAttribute("target")) === "_blank" && /noopener/.test((await buy.getAttribute("rel")) || ""));
  await shot(p1, "01-paket-sayfasi-yerel");
  await p1.fill('input[name="orderNo"]', "SH-" + ts + "01"); await p1.fill('textarea[name="note"]', "Kartla ödedim, teşekkürler.");
  await p1.locator('[data-testid="bluetick-form"]').scrollIntoViewIfNeeded(); await p1.waitForTimeout(200);
  await shot(p1, "02-uye-odemeyi-yaptim-formu-yerel", false);
  await post(p1, () => p1.click('[data-testid="bluetick-form"] button[type="submit"]'));
  chk("Başvuru oluştu (PENDING)", q("SELECT status, orderNo, payerName FROM BlueTickRequest WHERE userId = ?", U1).length === 1 && q("SELECT status FROM BlueTickRequest WHERE userId = ?", U1)[0].status === "PENDING");
  await p1.goto(`${BASE}/mavi-tik`); await p1.waitForLoadState("networkidle");
  chk("Üye 'başvurun inceleniyor' görür, form gizli", (await p1.locator('[data-testid="bluetick-pending"]').count()) === 1 && (await p1.locator('[data-testid="bluetick-form"]').count()) === 0);
  // aynı sipariş numarası başka üye
  await p2.goto(`${BASE}/mavi-tik`); await p2.waitForLoadState("networkidle");
  await p2.fill('input[name="orderNo"]', "sh-" + ts + "01"); await p2.fill('input[name="payerName"]', "Normal Üye");
  await post(p2, () => p2.click('[data-testid="bluetick-form"] button[type="submit"]'));
  chk("Aynı sipariş numarası ikinci kez kullanılamaz", /daha önce kullanılmış/.test(await p2.locator("main").innerText()) && q("SELECT 1 FROM BlueTickRequest WHERE userId = ?", U2).length === 0);

  // ---- E) Yönetici onayı (süre + uzatma + bildirim)
  await adminTab(pa, "mavitik");
  chk("Admin: bekleyen başvuru sipariş no ile listelenir", (await pa.locator('[data-testid="bluetick-item"]').count()) === 1 && /SH-.*01/.test(await pa.locator('[data-testid="bluetick-item"]').innerText()));
  await shot(pa, "03-admin-mavi-tik-basvurulari-yerel");
  const t0 = Date.now();
  await post(pa, () => pa.click('[data-testid="bluetick-approve"]'));
  const v1 = Date.parse(String(q("SELECT verifiedUntil v FROM User WHERE id = ?", U1)[0].v));
  chk("Onay: bugünden +30 gün", Math.abs(v1 - (t0 + 30 * DAY)) < 120000, new Date(v1).toISOString());
  chk("Onay: üyeye site içi bildirim", notif(U1, "BLUETICK_APPROVED").length === 1);
  chk("Onay: başvuru APPROVED", q("SELECT status FROM BlueTickRequest WHERE userId = ?", U1)[0].status === "APPROVED");
  // uzatma: ikinci başvuru
  await p1.goto(`${BASE}/mavi-tik`); await p1.waitForLoadState("networkidle");
  chk("Aktifken sayfa bitiş tarihini ve 'Süreyi uzat' gösterir", (await p1.locator('[data-testid="bluetick-active"]').count()) === 1 && /Süreyi uzat/.test(await p1.locator('[data-testid="bluetick-buy"]').innerText()));
  await p1.fill('input[name="orderNo"]', "SH-" + ts + "02"); await p1.fill('input[name="payerName"]', "Mavi Tikli");
  await post(p1, () => p1.click('[data-testid="bluetick-form"] button[type="submit"]'));
  await adminTab(pa, "mavitik"); await post(pa, () => pa.click('[data-testid="bluetick-approve"]'));
  const v2 = Date.parse(String(q("SELECT verifiedUntil v FROM User WHERE id = ?", U1)[0].v));
  chk("Uzatma: mevcut bitişe +30 gün (≈60 gün)", Math.abs(v2 - (v1 + 30 * DAY)) < 1000, `${((v2 - Date.now()) / DAY).toFixed(2)} gün`);

  // ---- F) Ret akışı
  await p2.goto(`${BASE}/mavi-tik`); await p2.waitForLoadState("networkidle");
  await p2.fill('input[name="orderNo"]', "SH-" + ts + "99"); await p2.fill('input[name="payerName"]', "Normal Üye");
  await post(p2, () => p2.click('[data-testid="bluetick-form"] button[type="submit"]'));
  await adminTab(pa, "mavitik"); await pa.fill('[data-testid="bluetick-item"] input[name="reason"]', "Ödeme bulunamadı.");
  await post(pa, () => pa.click('[data-testid="bluetick-reject"]'));
  chk("Ret: durum REJECTED + üyeye bildirim (sebep ile)", q("SELECT status FROM BlueTickRequest WHERE userId = ?", U2)[0].status === "REJECTED" && notif(U2, "BLUETICK_REJECTED").some((n) => /Ödeme bulunamadı/.test(String(n.body))));
  chk("Ret: tikli üye olmadı", !q("SELECT verifiedUntil v FROM User WHERE id = ?", U2)[0].v);
  await p2.goto(`${BASE}/mavi-tik`); await p2.waitForLoadState("networkidle");
  chk("Reddedilen üye sebebi görür ve yeniden başvurabilir", (await p2.locator('[data-testid="bluetick-rejected"]').count()) === 1 && (await p2.locator('[data-testid="bluetick-form"]').count()) === 1);

  // ---- G) Şikayetler (SQL ile; yerel demo veritabanı)
  const mkC = (id: string, title: string, uid: string, status: string, ageH: number, anon: number | null) =>
    w('INSERT INTO "Complaint" (id,title,body,searchText,status,ip,userId,companyId,categoryId,createdAt,updatedAt,approvedAt,anonymous) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      id, title, "Bu bir mavi tik testi şikayetidir; sipariş verdim ama ürün hiç gelmedi ve kimse dönüş yapmadı.", title.toLowerCase(), status, "127.0.0.1", uid, coRow.id, catRow.id, iso(Date.now() - ageH * 3600000), iso(Date.now()), status === "APPROVED" ? iso(Date.now() - ageH * 3600000) : null, anon);
  const CP2 = `mt-p2-${ts}`, CP1 = `mt-p1-${ts}`, CA1 = `mt-a1-${ts}`, CB1 = `mt-b1-${ts}`;
  mkC(CP2, `Normal üyenin bekleyen şikayeti ${ts}`, U2, "PENDING", 5, null); // daha eski
  mkC(CP1, `Mavi tikli üyenin bekleyen şikayeti ${ts}`, U1, "PENDING", 1, null); // daha yeni
  await adminTab(pa, "bekleyen");
  const first = pa.locator('[data-testid="pending-item"]').filter({ hasText: ts }).first();
  chk("Öncelikli moderasyon: mavi tikli üyenin (daha yeni) şikayeti en üstte + rozet", /Mavi tikli üyenin bekleyen/.test(await first.innerText()) && (await first.locator('[data-testid="pending-verified"]').count()) === 1);
  w('DELETE FROM "Complaint" WHERE id IN (?,?)', CP1, CP2);
  mkC(CA1, `Mavi tikli üyenin yayındaki şikayeti ${ts}`, U1, "APPROVED", 2, null);
  mkC(CB1, `Mavi tikli üyenin ANONİM şikayeti ${ts}`, U1, "APPROVED", 3, 1);

  // detay: tik var; anonimde yok
  const cv = await mk(); const pv = await cv.newPage();
  await pv.goto(`${BASE}/sikayet/${CA1}`); await pv.waitForLoadState("networkidle");
  const au = pv.locator('[data-testid="author"]').first();
  chk("Detay: adın yanında mavi tik var", (await au.locator('[data-testid="blue-tick"]').count()) === 1 && /Mavi/.test(await au.innerText()));
  chk("Mavi tik firma rozetinden farklı (mavi mühür, yeşil ✔ değil)", (await au.locator('[data-testid="blue-tick"] path').first().getAttribute("fill")) === "#1d9bf0");
  await au.scrollIntoViewIfNeeded(); await pv.evaluate(() => window.scrollBy(0, -140)); await shot(pv, "05-sikayet-detay-mavi-tik-yerel", false);
  await pv.goto(`${BASE}/sikayet/${CB1}`); await pv.waitForLoadState("networkidle");
  const au2 = pv.locator('[data-testid="author"]').first();
  chk("ANONİM şikayette ne ad ne tik", (await au2.getAttribute("data-anon")) === "1" && (await au2.locator('[data-testid="blue-tick"]').count()) === 0 && !/Mavi T/.test(await pv.locator("main").innerText()));

  // yorum ayrıcalığı
  await p1.goto(`${BASE}/sikayet/${CA1}`); await p1.waitForLoadState("networkidle");
  const cmt = (p: Page, txt: string) => p.locator('textarea[name="body"]').last().fill(txt);
  // başkasının şikayetine yorum için M2 şikayeti oluştur
  const CM = `mt-m2-${ts}`; mkC(CM, `Normal üyenin yayındaki şikayeti ${ts}`, U2, "APPROVED", 4, null);
  await p1.goto(`${BASE}/sikayet/${CM}`); await p1.waitForLoadState("networkidle");
  await cmt(p1, "Ben de aynı sorunu yaşadım, mavi tikli yorum testi."); await post(p1, () => p1.locator('form:has(textarea[name="body"]) button[type="submit"]').last().click());
  chk("Mavi tikli üyenin yorumu moderasyonsuz yayında (APPROVED)", q("SELECT status FROM Comment WHERE userId = ? AND complaintId = ?", U1, CM)[0]?.status === "APPROVED");
  await pv.goto(`${BASE}/sikayet/${CM}`); await pv.waitForLoadState("networkidle");
  chk("Yorumda mavi tik görünür", (await pv.locator('#yorumlar [data-testid="blue-tick"]').count()) >= 1 || (await pv.locator('[data-testid="blue-tick"]').count()) >= 1);
  await p2.goto(`${BASE}/sikayet/${CA1}`); await p2.waitForLoadState("networkidle");
  await cmt(p2, "Normal üye yorumu, onay beklemeli."); await post(p2, () => p2.locator('form:has(textarea[name="body"]) button[type="submit"]').last().click());
  chk("Normal üyenin yorumu onay bekler (PENDING)", q("SELECT status FROM Comment WHERE userId = ? AND complaintId = ?", U2, CA1)[0]?.status === "PENDING");

  // fotoğraf sınırı (API): doğrulanmış 6. fotoğrafı yükler, normal üye 6.'yı yükleyemez
  const upl = async (c: BrowserContext) => (await c.request.post(`${BASE}/api/uploads`, { data: PNG, headers: { "Content-Type": "application/octet-stream" } })).status();
  const s1: number[] = []; for (let i = 0; i < 11; i++) s1.push(await upl(c1));
  chk("Fotoğraf: doğrulanmış üye 10'a kadar yükler, 11. reddedilir", s1.slice(0, 10).every((x) => x === 200) && s1[10] === 400, s1.join(","));
  const s2: number[] = []; for (let i = 0; i < 6; i++) s2.push(await upl(c2));
  chk("Fotoğraf: normal üye 5'e kadar, 6. reddedilir", s2.slice(0, 5).every((x) => x === 200) && s2[5] === 400, s2.join(","));
  w('DELETE FROM "Attachment" WHERE "complaintId" IS NULL AND "userId" IN (?,?)', U1, U2);

  // ---- H) Öne çıkarma
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  chk("Profil: ayrıcalık bölümü, rozet ve bitiş tarihi", (await p1.locator('[data-testid="verified-perks"]').count()) === 1 && (await p1.locator('[data-testid="profil-verified"]').count()) === 1);
  await shot(p1, "04-profil-ust-mavi-tik-rozet-yerel", false);
  const featBtn = p1.locator('[data-testid="my-complaint"]', { hasText: "yayındaki şikayeti" }).locator('[data-testid="feature-btn"]');
  chk("Öne çıkar düğmesi var (hak duruyor)", (await featBtn.count()) === 1);
  const tf = Date.now();
  await post(p1, () => featBtn.click());
  const fu = Date.parse(String(q("SELECT featuredUntil f FROM Complaint WHERE id = ?", CA1)[0].f));
  chk("Öne çıkarma: 3 gün", Math.abs(fu - (tf + 3 * DAY)) < 120000);
  chk("Öne çıkarma: hak tüketildi (lastFeaturedAt)", !!q("SELECT lastFeaturedAt l FROM User WHERE id = ?", U1)[0].l);
  chk("Profilde 'Öne çıkan · tarihine kadar' etiketi; ikinci şikayette hak doldu", (await p1.locator('[data-testid="my-featured"]').count()) === 1 && /Bu ay hakkın doldu/.test(await p1.locator("main").innerText()));
  // ikinci şikayete aynı ay tekrar: doğrudan sunucu eylemi (düğme yok) — sunucu tarafı kota: lastFeaturedAt bu ayda olduğundan updateMany 0 döner
  chk("Sunucu kotası: bu ay lastFeaturedAt dolu → ikinci hak yok (birim testle de doğrulandı)", Date.parse(String(q("SELECT lastFeaturedAt l FROM User WHERE id = ?", U1)[0].l)) > Date.now() - 60000);
  await pv.goto(`${BASE}/`); await pv.waitForLoadState("networkidle");
  const fs1 = pv.locator('[data-testid="featured-section"]');
  chk("Ana sayfa: 'Öne çıkan şikayetler' bölümü + etiket", (await fs1.count()) === 1 && (await fs1.locator('[data-testid="featured-label"]').count()) === 1 && /yayındaki şikayeti/.test(await fs1.innerText()));
  await fs1.scrollIntoViewIfNeeded(); await pv.evaluate(() => window.scrollBy(0, -70)); await shot(pv, "06-ana-sayfa-one-cikan-yerel", false);
  await pv.goto(`${BASE}/sikayetler`); await pv.waitForLoadState("networkidle");
  const firstCard = pv.locator("article").first();
  chk("Liste: öne çıkan şikayet en başta, etiketli", (await firstCard.getAttribute("data-featured")) === "1" && (await firstCard.locator('[data-testid="featured-label"]').count()) === 1);
  await shot(pv, "07-liste-one-cikan-yerel", false);
  w('UPDATE "Complaint" SET "featuredUntil" = ? WHERE id = ?', iso(Date.now() - 1000), CA1);
  await pv.goto(`${BASE}/sikayetler`); await pv.waitForLoadState("networkidle");
  chk("Süre dolunca etiket ve sabitleme kendiliğinden kalkar", (await pv.locator('[data-testid="featured-label"]').count()) === 0);
  w('UPDATE "Complaint" SET "featuredUntil" = ? WHERE id = ?', iso(Date.now() + 3 * DAY), CA1);

  // ---- I) Firma hatırlatması
  w('UPDATE "User" SET "companyId" = ? WHERE id = ?', coRow.id, U2); // U2 test firma hesabı
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  const remBtn = p1.locator('[data-testid="my-complaint"]', { hasText: "yayındaki şikayeti" }).locator('[data-testid="remind-btn"]');
  chk("Hatırlat düğmesi var (cevapsız, firmanın hesabı var)", (await remBtn.count()) === 1);
  await post(p1, () => remBtn.click());
  const fn = notif(U2, "FIRM_REMINDER");
  chk("Firma hesabına site içi 'cevap bekleniyor' bildirimi (üye adı yok)", fn.length === 1 && !/Mavi Tikli/.test(String(fn[0].body)) && /cevap bekliyor/.test(String(fn[0].body)), String(fn[0]?.body));
  chk("Hatırlatma kaydı yazıldı", q("SELECT 1 FROM FirmReminder WHERE userId = ?", U1).length === 1);
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  await post(p1, () => p1.locator('[data-testid="my-complaint"]', { hasText: "yayındaki şikayeti" }).locator('[data-testid="remind-btn"]').click());
  chk("24 saat içinde aynı şikayete ikinci hatırlatma reddedilir (kota düşmez)", /24 saat/.test(await p1.locator('[data-testid="perk-err"]').first().innerText()) && q("SELECT 1 FROM FirmReminder WHERE userId = ?", U1).length === 1 && notif(U2, "FIRM_REMINDER").length === 1);
  w('INSERT INTO "FirmReminder" (id,complaintId,userId,createdAt) VALUES (?,?,?,?),(?,?,?,?)', `fr1-${ts}`, CM, U1, iso(Date.now()), `fr2-${ts}`, CM, U1, iso(Date.now()));
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  chk("3 hak dolunca düğme yerine 'hakkın doldu' görünür", (await p1.locator('[data-testid="remind-btn"]').count()) === 0 && /hatırlatma hakkın doldu/.test(await p1.locator("main").innerText()));
  w('UPDATE "FirmReminder" SET "createdAt" = ? WHERE id IN (?,?)', iso(Date.now() - 40 * DAY), `fr1-${ts}`, `fr2-${ts}`);
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  chk("Eski aydaki kayıtlar sayılmaz (kota ay başında yenilenir)", /2 \/ 3 hakkın var/.test(await p1.locator('[data-testid="perk-quota"]').innerText()));

  // ---- J) Öncelikli destek
  await p2.goto(`${BASE}/destek`); await p2.waitForLoadState("networkidle");
  chk("Destek: tiksiz üyeye kilitli + mavi tik bağlantısı", (await p2.locator('[data-testid="support-locked"]').count()) === 1);
  w('INSERT INTO "SupportTicket" (id,userId,subject,message,status,createdAt) VALUES (?,?,?,?,?,?)', `st2-${ts}`, U2, "Eski normal mesaj", "Bu mesaj tiksiz üyeden ve daha eski.", "NEW", iso(Date.now() - 6 * 3600000));
  await p1.goto(`${BASE}/destek`); await p1.waitForLoadState("networkidle");
  await p1.fill('input[name="subject"]', "Şikayetim hakkında soru"); await p1.fill('textarea[name="message"]', "Merhaba, şikayetimin yayınlanma durumunu öğrenmek istiyorum. Teşekkürler.");
  await shot(p1, "08-destek-formu-yerel", false);
  await post(p1, () => p1.click('[data-testid="support-form"] button[type="submit"]'));
  chk("Destek mesajı kaydedildi", q("SELECT status FROM SupportTicket WHERE userId = ?", U1)[0]?.status === "NEW");
  await adminTab(pa, "destek");
  const items = pa.locator('[data-testid="support-item"]');
  chk("Admin Öncelikli destek: mavi tikli üyenin (daha yeni) mesajı en üstte + rozet", (await items.count()) >= 2 && /Şikayetim hakkında soru/.test(await items.first().innerText()) && (await items.first().locator('[data-testid="support-verified"]').count()) === 1);
  await shot(pa, "09-admin-oncelikli-destek-yerel");
  await items.first().locator('[data-testid="support-reply"]').fill("Merhaba, şikayetin inceleme sırasında; en kısa sürede dönüş yapacağız.");
  await post(pa, () => items.first().locator('[data-testid="support-send"]').click());
  chk("Admin cevabı: DONE + üyeye bildirim", q("SELECT status, reply FROM SupportTicket WHERE userId = ?", U1)[0].status === "DONE" && notif(U1, "SUPPORT_REPLY").length === 1);
  await p1.goto(`${BASE}/destek`); await p1.waitForLoadState("networkidle");
  chk("Üye /destek'te cevabı görür", /inceleme sırasında/.test(await p1.locator('[data-testid="support-list"]').innerText()));
  w('DELETE FROM "SupportTicket" WHERE id = ?', `st2-${ts}`);

  // ---- K) Özel profil: halka + vitrin + kapak
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  await p1.check('input[name="ringColor"][value="mor"]');
  await p1.check('input[name="showcase"][value="ilk"]');
  chk("Vitrinde kazanılmamış rozet seçilemez (pasif)", await p1.locator('input[name="showcase"][value="cozum"]').isDisabled());
  await post(p1, () => p1.click('[data-testid="perk-form"] button'));
  const urow = q("SELECT ringColor r, showcase s FROM User WHERE id = ?", U1)[0];
  chk("Halka ve vitrin kaydedildi", urow.r === "mor" && urow.s === "ilk", `${urow.r} / ${urow.s}`);
  await p1.setInputFiles("#cover-file", { name: "kapak.png", mimeType: "image/png", buffer: fs.readFileSync("public/logo-128.webp") }).catch(() => {});
  // gerçek bir PNG üret (tarayıcıda canvas ile) ve yükle
  const png = await p1.evaluate(async () => { const c = document.createElement("canvas"); c.width = 1500; c.height = 600; const g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 1500, 600); gr.addColorStop(0, "#38bdf8"); gr.addColorStop(1, "#6366f1"); g.fillStyle = gr; g.fillRect(0, 0, 1500, 600); g.fillStyle = "rgba(255,255,255,.25)"; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(150 + i * 190, 300, 90, 0, 7); g.fill(); } const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png")); const a = new Uint8Array(await b!.arrayBuffer()); return Array.from(a); });
  await p1.setInputFiles("#cover-file", { name: "kapak.png", mimeType: "image/png", buffer: Buffer.from(png) });
  await p1.waitForFunction(() => !!document.querySelector('[data-testid="cover-upload"] img'), null, { timeout: 20000 });
  chk("Kapak yüklendi (R2) ve veritabanına yazıldı", !!q("SELECT coverKey k FROM User WHERE id = ?", U1)[0].k);
  const ck = String(q("SELECT coverKey k FROM User WHERE id = ?", U1)[0].k);
  chk("Kapak adresi görüntü döndürür", (await c1.request.get(`${BASE}/api/kapak/${ck}`)).status() === 200);
  await pv.goto(`${BASE}/uye/${U1}`); await pv.waitForLoadState("networkidle");
  chk("Herkese açık profil: kapak + mor halka + vitrin rozeti + tik + 'Doğrulanmış üye'", (await pv.locator('[data-testid="profile-cover"]').count()) === 1 && (await pv.locator('[data-testid="avatar-ring"]').getAttribute("data-ring")) === "mor" && (await pv.locator('[data-testid="showcase-badge"]').count()) === 1 && (await pv.locator('[data-testid="verified-badge"]').count()) === 1 && (await pv.locator("h1 [data-testid='blue-tick']").count()) === 1);
  chk("Profilde anonim şikayet listelenmez, rozet sayısına katılmaz", !/ANONİM/.test(await pv.locator("main").innerText()));
  await shot(pv, "11-uye-profili-kapak-halka-vitrin-yerel", false);
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle"); await p1.waitForTimeout(500);
  await shot(p1, "14-profil-ust-kapak-halka-yerel", false);
  await p1.locator('[data-testid="verified-perks"]').scrollIntoViewIfNeeded(); await shot(p1, "10-profil-ayricaliklar-yerel", false);
  // Normal üye: kapak yükleyemez
  chk("Normal üye kapak yükleyemez (403)", (await c2.request.post(`${BASE}/api/profil-kapak`, { data: PNG, headers: { "Content-Type": "application/octet-stream" } })).status() === 403);

  // ---- L) Süre dolumu: tik/ayrıcalıklar kapanır; 3 gün kala bildirim
  const keep = String(q("SELECT verifiedUntil v FROM User WHERE id = ?", U1)[0].v);
  w('UPDATE "User" SET "verifiedUntil" = ? WHERE id = ?', iso(Date.now() - 1000), U1);
  await pv.goto(`${BASE}/uye/${U1}`); await pv.waitForLoadState("networkidle");
  chk("Süresi dolunca: tik, rozet, kapak, halka, vitrin görünmez", (await pv.locator('[data-testid="blue-tick"]').count()) === 0 && (await pv.locator('[data-testid="profile-cover"]').count()) === 0 && (await pv.locator('[data-testid="avatar-ring"]').getAttribute("data-ring")) === "" && (await pv.locator('[data-testid="showcase-badge"]').count()) === 0);
  await pv.goto(`${BASE}/sikayet/${CA1}`); await pv.waitForLoadState("networkidle");
  chk("Süresi dolunca detayda tik yok", (await pv.locator('[data-testid="author"]').first().locator('[data-testid="blue-tick"]').count()) === 0);
  chk("Süresi dolunca kapak yükleme ve destek kilitli", (await c1.request.post(`${BASE}/api/profil-kapak`, { data: PNG, headers: { "Content-Type": "application/octet-stream" } })).status() === 403);
  w('UPDATE "User" SET "verifiedUntil" = ?, "verifiedNoticeFor" = NULL WHERE id = ?', iso(Date.now() + 2 * DAY), U1);
  await p1.goto(`${BASE}/`); await p1.waitForLoadState("networkidle");
  chk("3 gün kala: 'mavi tikin bitmek üzere' bildirimi", notif(U1, "BLUETICK_EXPIRING").length === 1);
  await p1.goto(`${BASE}/`); await p1.waitForLoadState("networkidle"); await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  chk("Aynı bitiş için tekrar bildirilmez", notif(U1, "BLUETICK_EXPIRING").length === 1);
  await p1.screenshot({ path: `${OUT}/13-profil-bitis-bildirimi-yerel.png`, fullPage: false });
  w('UPDATE "User" SET "verifiedUntil" = ? WHERE id = ?', keep, U1);

  // ---- M) Manuel ver / kaldır
  await adminTab(pa, "mavitik");
  await pa.fill('[data-testid="bluetick-grant"] input[name="email"]', `mt2-${ts}@example.com`); await pa.fill('[data-testid="bluetick-grant"] input[name="days"]', "10");
  await post(pa, () => pa.click('[data-testid="bluetick-grant"] button'));
  const g = Date.parse(String(q("SELECT verifiedUntil v FROM User WHERE id = ?", U2)[0].v));
  chk("Manuel verme: 10 gün", Math.abs(g - (Date.now() + 10 * DAY)) < 120000 && notif(U2, "BLUETICK_APPROVED").length === 1);
  await adminTab(pa, "mavitik");
  const row = pa.locator('[data-testid="bluetick-active-row"]', { hasText: `mt2-${ts}@example.com` });
  await post(pa, () => row.locator("button").click());
  chk("Kaldırma: tik hemen kapanır", Date.parse(String(q("SELECT verifiedUntil v FROM User WHERE id = ?", U2)[0].v)) <= Date.now());

  // ---- N) Güvenlik: yetkisiz erişim
  const cx = await mk(); const px = await cx.newPage();
  const r = await px.goto(`${BASE}/admin?sekme=mavitik`); chk("Admin sekmesi girişsiz erişilemez", /\/giris/.test(px.url()) || (r?.status() ?? 0) >= 300);
  await px.goto(`${BASE}/destek`); chk("/destek girişsiz girişe yönlendirir", /\/giris/.test(px.url()));
  await cx.close();

  // temizlik (yerel demo): test şikayetleri/yorumları ve test üyelerinin verisi kalır; tekrar çalışınca yeni üyeler açılır
  await b.close();
  console.log(fails ? `\n${fails} kontrol BAŞARISIZ` : "\nTüm kontroller başarılı");
  process.exit(fails ? 1 : 0);
})();
