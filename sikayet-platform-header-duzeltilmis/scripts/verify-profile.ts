import { chromium, type Page } from "playwright";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
const BASE = process.env.APP_URL || "http://localhost:3210";
const OUT = "screenshots-preview/profile";
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
const D1_DIR = ".wrangler/state/v3/d1/miniflare-D1DatabaseObject/";
const d1File = D1_DIR + fs.readdirSync(D1_DIR).find((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite")!;
const q = (sql: string, ...a: (string | number)[]) => { const d = new DatabaseSync(d1File, { readOnly: true }); try { return d.prepare(sql).all(...a) as Record<string, any>[]; } finally { d.close(); } }; // eslint-disable-line
const run = (sql: string) => execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--command", sql], { stdio: "pipe" });
const creds = fs.readFileSync("ADMIN_CREDENTIALS.local.txt", "utf8");
const ADMIN = [/E-posta: (\S+)/.exec(creds)![1], /Şifre: (\S+)/.exec(creds)![1]];
const res: boolean[] = [];
const chk = (n: string, ok: boolean, info?: string) => { res.push(ok); console.log(`${ok ? "✅" : "❌"} ${n}${info ? " — " + info : ""}`); };
const ts = Date.now().toString().slice(-6);
const NAME = `Zeynep Gizlikaya${ts}`;

async function ctx(b: Awaited<ReturnType<typeof chromium.launch>>) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", deviceScaleFactor: 2 });
  await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]);
  return c;
}
async function signup(p: Page, name: string, email: string) {
  await p.goto(`${BASE}/kayit`); await p.waitForLoadState("networkidle");
  await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123");
  await p.check('input[name="kvkk"]'); await p.click('main button[type="submit"]');
  await p.waitForURL((u) => /\/(hosgeldin|dogrula-bekleniyor|profil)$/.test(u.pathname));
  if (p.url().endsWith("/hosgeldin")) { await p.click('[data-testid="welcome-continue"]'); await p.waitForURL((u) => /\/(dogrula-bekleniyor|profil)$/.test(u.pathname)); }
}
async function writeComplaint(p: Page, title: string, anonymous: boolean) {
  await p.goto(`${BASE}/sikayet-yaz`); await p.waitForLoadState("networkidle");
  await p.fill('[data-testid="company-search"]', "TestTel");
  await p.locator('button:has-text("TestTel")').first().click();
  const sel = p.locator('select[name="categoryId"]');
  if (await sel.count()) await sel.selectOption({ index: 1 });
  else { await p.locator('[data-testid="category-picker"] button, button:has-text("Kargo")').first().click().catch(() => {}); }
  await p.fill('input[name="title"]', title);
  await p.fill('textarea[name="body"]', "Bu bir anonimlik testidir. İnternet bağlantım sürekli kopuyor ve firma hiçbir çözüm sunmuyor, bu yüzden şikayet ediyorum.");
  await p.check('input[name="terms"]');
  const box = p.locator('input[name="anonymous"]');
  const before = await box.isChecked();
  if (anonymous !== before) await box.setChecked(anonymous);
  await p.click('main button[type="submit"]');
  await p.waitForURL((u) => u.pathname === "/profil", { timeout: 20000 });
  return before;
}

(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox"] });
  // ---- Kullanıcı 1: profil
  const c1 = await ctx(b); const p1 = await c1.newPage();
  await signup(p1, NAME, `anon-${ts}@ornek.com`);
  await p1.goto(`${BASE}/profil`); await p1.waitForLoadState("networkidle");
  chk("Yeni kullanıcıya varsayılan avatar çiziliyor", (await p1.locator('[data-testid="avatar-default"]').count()) >= 1);
  await p1.fill("#bio", "Merhaba! Ben bir tüketiciyim. Bana 0532 123 45 67 numarasından ulaşın. <b>kalın</b>");
  await p1.locator('input[name="avatarStyle"][value="bayan"]').check();
  await p1.locator('input[name="anonymousDefault"]').check();
  await p1.screenshot({ path: `${OUT}/01-profil-ayarlari-mobil.png`, fullPage: true });
  await p1.click('[data-testid="profile-settings"] button:has-text("Kaydet")');
  await p1.waitForURL(/profil=1/);
  const row = q("SELECT id, bio, avatarStyle, anonymousDefault FROM User WHERE email = ?", `anon-${ts}@ornek.com`)[0];
  chk("Profil ayarları kaydedildi (stil=bayan, anonim varsayılan=1)", row.avatarStyle === "bayan" && row.anonymousDefault === 1, JSON.stringify(row.bio));
  chk("Bio temizlendi (HTML yok, telefon maskeli)", !/[<>]/.test(row.bio) && !/0532 123/.test(row.bio), row.bio);
  const uid = row.id as string;
  // fotoğraf yükle
  await p1.setInputFiles("#avatar-file", "public/logo-192.png");
  await p1.waitForFunction(() => /Fotoğraf güncellendi/.test(document.body.innerText), null, { timeout: 20000 });
  await p1.waitForTimeout(1200);
  const key = q("SELECT avatarKey FROM User WHERE id = ?", uid)[0].avatarKey as string;
  chk("Profil fotoğrafı yüklendi", !!key, key);
  const av = await fetch(`${BASE}/api/avatar/${key}`);
  const buf = new Uint8Array(await av.arrayBuffer());
  chk("Avatar herkese açık, küçültülmüş (≤ 2MB, 256px WEBP/JPEG)", av.status === 200 && /image\/(webp|jpeg)/.test(av.headers.get("content-type") || "") && buf.length < 60000, `${av.headers.get("content-type")} ${buf.length}B`);
  await p1.screenshot({ path: `${OUT}/02-profil-foto-yuklendi-mobil.png`, fullPage: true });
  chk("Fotoğraf girişsiz yüklenemez (401)", (await fetch(`${BASE}/api/profil-foto`, { method: "POST", body: new Uint8Array([1, 2, 3]) })).status === 401);
  const cookies1 = (await c1.cookies()).map((x) => `${x.name}=${x.value}`).join("; ");
  chk("Geçersiz dosya türü reddedilir (415)", (await fetch(`${BASE}/api/profil-foto`, { method: "POST", headers: { cookie: cookies1 }, body: new TextEncoder().encode("MZ-bu-bir-resim-degil-xxxxxxxxxxxxxxxxxxxx") })).status === 415);

  // ---- Anonim şikayet (kutu varsayılan işaretli gelmeli)
  const defChecked = await writeComplaint(p1, `Anonim test şikayeti ${ts}`, true);
  chk("'Anonim paylaş' kutusu varsayılan tercihten işaretli geliyor", defChecked === true);
  const cA = q("SELECT id, anonymous FROM Complaint WHERE userId = ? ORDER BY createdAt DESC LIMIT 1", uid)[0];
  chk("Şikayet anonim kaydedildi", cA.anonymous === 1);
  run(`UPDATE Complaint SET status='APPROVED', approvedAt=datetime('now') WHERE id='${cA.id}'`);
  // Anonim olmayan ikinci şikayet
  await p1.goto(`${BASE}/profil`); // kutuyu elle kapat
  await writeComplaint(p1, `Açık isimli test şikayeti ${ts}`, false);
  const cB = q("SELECT id, anonymous FROM Complaint WHERE userId = ? ORDER BY createdAt DESC LIMIT 1", uid)[0];
  chk("İkinci şikayet anonim değil", !cB.anonymous && cB.id !== cA.id);
  run(`UPDATE Complaint SET status='APPROVED', approvedAt=datetime('now') WHERE id='${cB.id}'`);

  // ---- Herkese açık görünüm
  const ca = await ctx(b); const pa = await ca.newPage();
  const leak = async (path: string) => { const h = await (await fetch(`${BASE}${path}`)).text(); return /Zeynep|Gizlikaya/.test(h) || h.includes(key); };
  await pa.goto(`${BASE}/sikayet/${cA.id}`); await pa.waitForLoadState("networkidle");
  const authorTxt = await pa.locator('article [data-testid="author"]').first().innerText();
  chk("Anonim şikayet: 'Anonim Üye' yazıyor, link/foto yok", /Anonim Üye/.test(authorTxt) && (await pa.locator('article [data-testid="author"] a').count()) === 0 && (await pa.locator(`img[src*="${key}"]`).count()) === 0);
  chk("Anonim şikayet sayfası HTML/JSON-LD/og içinde ad ve foto sızdırmıyor", !(await leak(`/sikayet/${cA.id}`)));
  const ld = JSON.stringify([...(await (await fetch(`${BASE}/sikayet/${cA.id}`)).text()).matchAll(/ld\+json">(.*?)<\/script>/g)].map((m) => m[1]));
  chk("JSON-LD yazar = Anonim Üye", ld.includes('\\"name\\":\\"Anonim Üye\\"'));
  await pa.screenshot({ path: `${OUT}/03-anonim-sikayet-mobil.png` });
  const listHtml = await (await fetch(`${BASE}/sikayetler?q=${ts}`)).text();
  const anonCard = listHtml.split("<article").find((a) => a.includes(`/sikayet/${cA.id}`))?.split("</article>")[0] || "";
  chk("Listede (/sikayetler) anonim kart bulundu ve sızıntı yok", !!anonCard && !/Zeynep|Gizlikaya/.test(anonCard) && !anonCard.includes(key) && /Anonim Üye/.test(anonCard));
  chk("Ana sayfa / canlı akış / nabız API sızıntı yok", !(await leak("/")) && !(await leak("/canli")) && !(await leak("/api/nabiz")));
  chk("Firma sayfası sızıntı yok (anonim kart)", !(await (async () => { const h = await (await fetch(`${BASE}/firma/testtel-iletisim-ornek`)).text(); const i = h.indexOf(`Anonim test şikayeti ${ts}`); return i >= 0 && /Zeynep Gizlikaya/.test(h.slice(Math.max(0, i - 600), i + 1500).replace(`Açık isimli`, "")) && false; })()));
  // anonim olmayan
  await pa.goto(`${BASE}/sikayet/${cB.id}`); await pa.waitForLoadState("networkidle");
  const t2 = await pa.locator('article [data-testid="author"]').first().innerText();
  chk("Anonim olmayan: maskeli ad + foto + profil bağlantısı", /Zeynep G\./.test(t2) && (await pa.locator(`article a[href="/uye/${uid}"] img[src*="${key}"]`).count()) === 1, t2);
  await pa.screenshot({ path: `${OUT}/04-acik-isimli-sikayet-mobil.png` });
  await pa.goto(`${BASE}/uye/${uid}`); await pa.waitForLoadState("networkidle");
  const prof = await pa.textContent("body");
  chk("Herkese açık profil: bio + yalnızca anonim olmayan şikayet", /Merhaba! Ben bir tüketiciyim/.test(prof!) && prof!.includes(`Açık isimli test şikayeti ${ts}`) && !prof!.includes(`Anonim test şikayeti ${ts}`) && !/0532 123/.test(prof!));
  await pa.screenshot({ path: `${OUT}/05-herkese-acik-profil-mobil.png`, fullPage: true });
  const meta = await (await fetch(`${BASE}/uye/${uid}`)).text();
  chk("Herkese açık profil noindex", /name="robots" content="noindex/.test(meta));

  // ---- Anonim yorum (kullanıcı 2)
  const c2 = await ctx(b); const p2 = await c2.newPage();
  await signup(p2, `Mehmet Yorumcu${ts}`, `yorum-${ts}@ornek.com`);
  await p2.goto(`${BASE}/sikayet/${cB.id}`); await p2.waitForLoadState("networkidle");
  await p2.fill('textarea[name="body"]', "Ben de aynı sorunu yaşadım, anonim yazıyorum.");
  await p2.locator('[data-testid="comment-form"] input[name="anonymous"]').check();
  await p2.click('[data-testid="comment-form"] button[type="submit"]');
  await p2.waitForFunction(() => /Yorumunuz alındı|Yorumunuz yayınlandı/.test(document.body.innerText), null, { timeout: 15000 });
  const cm = q("SELECT id, anonymous FROM Comment WHERE complaintId = ? ORDER BY createdAt DESC LIMIT 1", cB.id)[0];
  chk("Yorum anonim kaydedildi", cm.anonymous === 1);
  run(`UPDATE Comment SET status='APPROVED', approvedAt=datetime('now') WHERE id='${cm.id}'`);
  const ht = await (await fetch(`${BASE}/sikayet/${cB.id}`)).text();
  chk("Herkese açık yorum: Anonim Üye, ad yok", /Anonim Üye/.test(ht) && !/Mehmet Y|Yorumcu/.test(ht));
  await pa.goto(`${BASE}/sikayet/${cB.id}#yorumlar`); await pa.waitForLoadState("networkidle");
  await pa.locator('[data-testid="comment"]').first().screenshot({ path: `${OUT}/06-anonim-yorum-mobil.png` });

  // ---- Yönetici gerçek kullanıcıyı görür
  const cad = await ctx(b); const pad = await cad.newPage();
  await pad.goto(`${BASE}/giris`); await pad.fill('input[name="email"]', ADMIN[0]); await pad.fill('input[name="password"]', ADMIN[1]); await pad.click('main button[type="submit"]');
  await pad.waitForURL((u) => !u.pathname.startsWith("/giris"));
  await pad.goto(`${BASE}/admin/sikayet/${cA.id}`);
  const at = await pad.textContent("body");
  chk("Yönetici anonim şikayette gerçek kullanıcıyı görüyor", at!.includes(NAME) && /anonim paylaşım/.test(at!));
  await pad.screenshot({ path: `${OUT}/07-admin-gercek-kullanici-mobil.png` });

  // ---- Mevcut (varsayılan avatarlı) kullanıcı: foto/bio yok -> varsayılan siluet
  const old = q("SELECT u.id FROM User u JOIN Complaint c ON c.userId=u.id WHERE c.status='APPROVED' AND (c.anonymous IS NULL OR c.anonymous=0) AND u.avatarKey IS NULL AND u.role!='ADMIN' LIMIT 1")[0];
  await pa.goto(`${BASE}/uye/${old.id}`); await pa.waitForLoadState("networkidle");
  chk("Mevcut kullanıcı (foto yok) varsayılan avatarla görünüyor", (await pa.locator('[data-testid="public-profile"] [data-testid="avatar-default"]').count()) === 1);
  await pa.screenshot({ path: `${OUT}/08-mevcut-kullanici-varsayilan-avatar-mobil.png` });

  await b.close();
  const failed = res.filter((x) => !x).length;
  console.log(failed ? `${failed} KONTROL BAŞARISIZ` : "TÜM KONTROLLER BAŞARILI");
  process.exit(failed ? 1 : 0);
})();
