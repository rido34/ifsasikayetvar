import { chromium, type Page } from "playwright";
import { createRequire } from "node:module";
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3211";
const OUT = "screenshots-preview/banadaoldu";
fs.mkdirSync(OUT, { recursive: true });
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
const q = (sql: string, ...a: (string | number)[]) => { const d = new DatabaseSync(d1File, { readOnly: true }); try { return d.prepare(sql).all(...a) as Record<string, any>[]; } finally { d.close(); } }; // eslint-disable-line
const creds = fs.readFileSync("ADMIN_CREDENTIALS.local.txt", "utf8");
const ADMIN = [/E-posta: (\S+)/.exec(creds)![1], /Şifre: (\S+)/.exec(creds)![1]];
const res: boolean[] = [];
const chk = (n: string, ok: boolean, info?: string) => { res.push(ok); console.log(`${ok ? "✅" : "❌"} ${n}${info ? " — " + info : ""}`); };

async function signup(p: Page, name: string, email: string) {
  await p.goto(`${BASE}/kayit`); await p.waitForLoadState("networkidle");
  await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123");
  await p.check('input[name="kvkk"]'); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
}

(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  const mk = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", deviceScaleFactor: 2 }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c; };
  const ts = Date.now().toString().slice(-6);
  const cRow = q(`SELECT id, title, userId, meTooCount FROM Complaint WHERE status='APPROVED' ORDER BY approvedAt DESC LIMIT 1`)[0];
  chk("Yerel veritabanında onaylı şikayet var", !!cRow?.id, cRow?.title);
  if (!cRow) { await b.close(); process.exit(1); }
  const id = cRow.id as string;
  const before = Number(cRow.meTooCount || 0);

  // 1) Girişsiz: düğme görünür, tıklayınca girişe gider
  const cg = await mk(); const pg = await cg.newPage();
  await pg.goto(`${BASE}/sikayet/${id}`); await pg.waitForLoadState("networkidle");
  const btn = pg.locator('[data-testid="metoo"]').first();
  chk("Detay sayfasında düğme ve sayı var", (await btn.count()) === 1 && (await btn.getAttribute("data-count")) === String(before));
  await btn.click();
  await pg.waitForURL((u) => u.pathname === "/giris");
  chk("Girişsiz tıklayınca giriş sayfasına gider (next şikayet)", /next=/.test(pg.url()) && decodeURIComponent(new URL(pg.url()).searchParams.get("next") || "").includes(`/sikayet/${id}`));
  await cg.close();

  // 2) Yeni üye oy verir, aç/kapa
  const c1 = await mk(); const p1 = await c1.newPage();
  await signup(p1, `Banada Test ${ts}`, `banada-${ts}@example.com`);
  const uid = q('SELECT id FROM User WHERE email = ?', `banada-${ts}@example.com`)[0]?.id;
  chk("Test üyesi oluştu", !!uid);
  await p1.goto(`${BASE}/sikayet/${id}`); await p1.waitForLoadState("networkidle");
  const b1 = p1.locator('[data-testid="metoo"]').first();
  await b1.scrollIntoViewIfNeeded(); await p1.evaluate(() => window.scrollBy(0, -80));
  await p1.screenshot({ path: `${OUT}/01-yerel-detay-once-mobil.png` });
  await Promise.all([p1.waitForResponse((r) => r.url().includes("/api/banadaoldu") && r.request().method() === "POST"), b1.click()]);
  await p1.waitForFunction((sel) => document.querySelector(sel)?.getAttribute("data-mine") === "1", '[data-testid="metoo"]');
  const afterClick = Number(await b1.getAttribute("data-count"));
  const dbAfter = Number(q('SELECT meTooCount FROM Complaint WHERE id = ?', id)[0].meTooCount);
  const row = q('SELECT userId FROM MeToo WHERE userId = ? AND complaintId = ?', uid, id);
  chk("Tıklanınca sayı +1, mine=1, satır yazıldı", afterClick === before + 1 && dbAfter === before + 1 && row.length === 1, `${before}→${afterClick}`);
  await p1.screenshot({ path: `${OUT}/02-yerel-detay-sonra-mobil.png` });
  // bildirim (ilk oy)
  const notice = q("SELECT type, body FROM Notification WHERE userId = ? AND type='ME_TOO' ORDER BY createdAt DESC LIMIT 1", cRow.userId)[0];
  chk("Yazara site içi bildirim gitti (kimlik yok)", !!notice && /Bana da oldu/.test(notice.body) && !notice.body.includes(`Banada Test ${ts}`), notice?.body);
  // kapa
  await Promise.all([p1.waitForResponse((r) => r.url().includes("/api/banadaoldu") && r.request().method() === "POST"), b1.click()]);
  await p1.waitForFunction((sel) => document.querySelector(sel)?.getAttribute("data-mine") === "0", '[data-testid="metoo"]');
  chk("Tekrar tıklanınca oy geri alınır", Number(await b1.getAttribute("data-count")) === before && q('SELECT 1 FROM MeToo WHERE userId = ? AND complaintId = ?', uid, id).length === 0);
  await Promise.all([p1.waitForResponse((r) => r.url().includes("/api/banadaoldu") && r.request().method() === "POST"), b1.click()]);
  await p1.waitForFunction((sel) => document.querySelector(sel)?.getAttribute("data-mine") === "1", '[data-testid="metoo"]');

  // 3) Liste kartı
  await p1.goto(`${BASE}/sikayetler?sirala=banada`); await p1.waitForLoadState("networkidle");
  const cardBtn = p1.locator("article").filter({ has: p1.locator(`a[href="/sikayet/${id}"]`) }).locator('[data-testid="metoo"]');
  chk("Liste kartında düğme ve güncel sayı var", (await cardBtn.count()) === 1 && (await cardBtn.getAttribute("data-count")) === String(before + 1) && (await cardBtn.getAttribute("data-mine")) === "1");
  chk("Sıralama seçeneği 'Bana da oldu' seçili", await p1.locator('select[name="sirala"]').inputValue() === "banada");
  await cardBtn.scrollIntoViewIfNeeded(); await p1.evaluate(() => window.scrollBy(0, -60));
  await p1.screenshot({ path: `${OUT}/03-yerel-liste-kart-mobil.png` });
  // sıralama: ilk kart en yüksek sayı
  const firstCount = Number(await p1.locator("article [data-testid='metoo']").first().getAttribute("data-count"));
  const max = Number(q("SELECT max(meTooCount) n FROM Complaint WHERE status='APPROVED'")[0].n);
  chk("En çok 'Bana da oldu' sıralaması doğru", firstCount === max, `${firstCount}/${max}`);

  // 4) Yazar kendi şikayetine basamaz
  const own = q("SELECT id FROM Complaint WHERE userId = ? AND status='APPROVED' LIMIT 1", uid)[0];
  // bu üyenin şikayeti yok; giriş yap yazar olarak — yazar id'sini biliyoruz ama şifresini değil.
  // Admin ile şikayet detayında sayıyı gör.
  const ca = await mk(); const pa = await ca.newPage();
  await pa.goto(`${BASE}/giris`); await pa.fill('input[name="email"]', ADMIN[0]); await pa.fill('input[name="password"]', ADMIN[1]); await pa.click('main button[type="submit"]');
  await pa.waitForURL((u) => u.pathname.startsWith("/admin") || u.pathname === "/");
  await pa.goto(`${BASE}/admin/sikayet/${id}`); await pa.waitForLoadState("networkidle");
  chk("Yönetici şikayet sayfasında sayıyı görür, kimlik listesi yok", /Bana da oldu/.test(await pa.locator("main").innerText()) && /🙋/.test(await pa.locator("main").innerText()) && !(await pa.locator("main").innerText()).includes(`banada-${ts}@`));

  // 5) Public HTML'de oy veren e-posta/ad yok
  const html = await (await fetch(`${BASE}/sikayet/${id}`)).text();
  chk("Herkese açık sayfada oy veren adı/e-posta yok", !html.includes(`banada-${ts}@`) && !html.includes(`Banada Test ${ts}`));
  const nav = await (await fetch(`${BASE}/api/nabiz`)).text();
  chk("Nabız API'de oy veren kimliği yok", !nav.includes(`banada-${ts}`) && /meTooCount/.test(nav));

  // 6) Sıralamalar sayfası
  const rs = await (await fetch(`${BASE}/siralamalar`)).text();
  chk("Sıralamalarda 'Bana da oldu' bölümü var", /En çok “Bana da oldu”/.test(rs) || /En çok "Bana da oldu"/.test(rs));

  await b.close();
  const okAll = res.every(Boolean);
  console.log(okAll ? "TÜM KONTROLLER BAŞARILI" : `${res.filter((x) => !x).length} KONTROL BAŞARISIZ`);
  process.exit(okAll ? 0 : 1);
})();
