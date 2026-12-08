import { BASE, browser, chk, done, go, mk, mkComplaint, outDir, q, signup, w } from "./e2e-lib";
import fs from "node:fs";
const OUT = outDir("paylas");
(async () => {
  w('DELETE FROM "RateLimit"');
  const b = await browser();
  const ts = Date.now().toString().slice(-6);
  const c1 = await mk(b); const p1 = await c1.newPage();
  const NAME = `Paylasim Deneme ${ts}`;
  const U = await signup(p1, NAME, `pay-${ts}@example.com`);
  const CA = `pay-an-${ts}`, CN = `pay-ac-${ts}`;
  mkComplaint(CA, `Kargom 10 gündür dağıtımda görünüyor teslim edilmedi ${ts}`, U, { anon: 1 });
  mkComplaint(CN, `Ücret iadesi yapılmadı ${ts}`, U, { resolved: 1 });
  const meta = async (path: string) => {
    const html = await (await fetch(`${BASE}${path}`)).text();
    const g = (prop: string) => new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`).exec(html)?.[1]?.replace(/&amp;/g, "&");
    return { html, title: g("og:title"), desc: g("og:description"), img: g("og:image"), tw: g("twitter:image"), w: g("og:image:width") };
  };
  // Anonim şikayet: OG + paylaşım düğmelerinde isim yok
  const m = await meta(`/sikayet/${CA}`);
  chk("OG başlık: başlık + durum", !!m.title?.includes("Kargom 10 gündür") && !!m.title?.includes("(Cevap bekleniyor)"), m.title);
  const firm = String(q('SELECT c.name FROM "Company" c JOIN "Complaint" x ON x.companyId = c.id WHERE x.id = ?', CA)[0].name);
  chk("OG açıklama: durum + firma", !!m.desc?.startsWith("Cevap bekleniyor · ") && !!m.desc?.includes(firm), m.desc);
  chk("OG görsel: şikayete özel kart 1200x630", !!m.img?.includes(`/api/og/sikayet/${CA}`) && m.w === "1200" && !!m.tw?.includes(`/api/og/sikayet/${CA}`));
  const first = NAME.split(" ")[0];
  chk("Anonim: sayfa HTML'inde/OG'de şikayetçi adı yok", !m.html.includes(first) && !m.html.includes(NAME));
  const img = await fetch(m.img!.replace(/^https?:\/\/[^/]+/, BASE));
  const buf = Buffer.from(await img.arrayBuffer());
  chk("Görsel PNG olarak üretiliyor", img.status === 200 && img.headers.get("content-type") === "image/png" && buf.subarray(1, 4).toString() === "PNG" && buf.readUInt32BE(16) === 1200 && buf.readUInt32BE(20) === 630);
  fs.writeFileSync(`${OUT}/03-og-gorseli-anonim-sikayet-yerel.png`, buf);
  const m2 = await meta(`/sikayet/${CN}`);
  chk("Çözülen şikayet: OG 'Çözüldü'", !!m2.title?.includes("(Çözüldü)"));
  const b2 = Buffer.from(await (await fetch(m2.img!.replace(/^https?:\/\/[^/]+/, BASE))).arrayBuffer());
  fs.writeFileSync(`${OUT}/04-og-gorseli-cozuldu-yerel.png`, b2);
  w(`UPDATE "Complaint" SET status='PENDING' WHERE id = ?`, CN);
  chk("Yayında olmayan şikayetin görseli 404", (await fetch(`${BASE}/api/og/sikayet/${CN}`)).status === 404);
  w(`UPDATE "Complaint" SET status='APPROVED' WHERE id = ?`, CN);
  chk("robots.txt /api/og/ izinli (sosyal ağ önizlemesi)", (await (await fetch(`${BASE}/robots.txt`)).text()).includes("Allow: /api/og/"));

  // Mobil görünüm + Web Share API (navigator.share sahte)
  const cv = await mk(b);
  await cv.addInitScript(() => { (navigator as unknown as { share: unknown }).share = async (d: unknown) => { (window as unknown as { __shared: unknown }).__shared = d; }; });
  const pv = await cv.newPage();
  await go(pv, `/sikayet/${CA}`);
  const sb = pv.locator('[data-testid="share-buttons"]');
  chk("Düğmeler: Paylaş… + WhatsApp, X, Facebook, Telegram, kopyala", (await sb.locator('[data-testid="share-native"]').count()) === 1 && (await sb.locator('[data-testid="share-whatsapp"],[data-testid="share-x"],[data-testid="share-facebook"],[data-testid="share-telegram"],[data-testid="share-copy"]').count()) === 5);
  const hrefs = await sb.locator("a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href).join(" "));
  chk("Bağlantılarda isim yok, şikayet URL'si var", !hrefs.includes(encodeURIComponent(first)) && hrefs.includes(encodeURIComponent(`/sikayet/${CA}`)) && hrefs.includes("t.me/share/url"));
  await sb.scrollIntoViewIfNeeded();
  await pv.screenshot({ path: `${OUT}/01-sikayet-paylas-dugmeleri-mobil-yerel.png` });
  await pv.click('[data-testid="share-native"]');
  const shared = await pv.evaluate(() => (window as unknown as { __shared: { url: string; text: string } }).__shared);
  chk("Web Share API: url + metin (isimsiz)", !!shared?.url?.endsWith(`/sikayet/${CA}`) && !shared.text.includes(first) && shared.text.includes(firm));
  // Web Share API olmayan tarayıcıda düğme gizli
  const cd = await mk(b); const pd = await cd.newPage(); await pd.addInitScript(() => { delete (Navigator.prototype as unknown as { share?: unknown }).share; });
  await go(pd, `/sikayet/${CA}`);
  chk("Web Share API yoksa 'Paylaş…' görünmez", (await pd.locator('[data-testid="share-native"]').count()) === 0);
  // Kopyala
  await cv.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  await pv.click('[data-testid="share-copy"]');
  const copied = await pv.locator('[data-testid="share-copy"]', { hasText: "Kopyalandı" }).waitFor({ timeout: 3000 }).then(() => true, () => false);
  chk("Linki kopyala → 'Kopyalandı ✓' ve panoda şikayet adresi", copied && (await pv.evaluate(() => navigator.clipboard.readText())).endsWith(`/sikayet/${CA}`));
  // Profil
  await go(pv, `/uye/${U}`);
  const ps = pv.locator('[data-testid="profile-share"]');
  chk("Herkese açık profilde paylaşım düğmeleri", (await ps.locator('[data-testid="share-whatsapp"]').count()) === 1);
  chk("Profil: anonim şikayet listelenmez", !(await pv.locator("main").innerText()).includes("Kargom 10 gündür"));
  await pv.screenshot({ path: `${OUT}/02-uye-profili-paylas-mobil-yerel.png` });
  const pm = await meta(`/uye/${U}`);
  chk("Profil OG: maskeli ad, noindex", !!pm.title && !pm.title.includes(NAME) && /noindex/.test(pm.html));
  await go(p1, "/profil");
  chk("Kendi profil sayfasında 'Profilimi paylaş'", (await p1.locator('[data-testid="profile-share"] [data-testid="share-copy"]').count()) === 1);
  await b.close(); done();
})();
