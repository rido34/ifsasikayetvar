import { ADMIN, BASE, browser, chk, done, go, iso, login, mk, mkComplaint, outDir, post, q, signup, w, DAY } from "./e2e-lib";
import fs from "node:fs";
const OUT = outDir("paketler");
const SUF = process.env.SHOT_SUFFIX ?? "yerel";
(async () => {
  w('DELETE FROM "RateLimit"');
  w(`DELETE FROM "Setting" WHERE "key" IN ('firmShopierUrl', 'firmPremiumPrice') OR "key" LIKE 'plan\\_%' ESCAPE '\\' OR "key" LIKE 'monthlySummary\\_%' ESCAPE '\\'`);
  const b = await browser();
  const ts = Date.now().toString().slice(-6);
  const mkCo = (key: string, name: string, extra: { until?: number | null; tier?: string | null } = {}) => {
    const id = `pk-${key}-${ts}`;
    w('INSERT INTO "Company" (id,name,nameNorm,slug,claimed,createdAt,premiumUntil,planTier) VALUES (?,?,?,?,1,?,?,?)', id, name, name.toLowerCase(), `pk-${key}-${ts}`, iso(Date.now()), extra.until ? iso(extra.until) : null, extra.tier ?? null);
    return { id, name, slug: id };
  };
  const STD = mkCo("std", `Zz Standart ${ts}`), PRO = mkCo("pro", `Zz Pro ${ts}`), KUR = mkCo("kur", `Zz Kurumsal ${ts}`), FREE = mkCo("free", `Zz Ucretsiz ${ts}`);
  const LEG = mkCo("leg", `Zz Eski Premium ${ts}`, { until: Date.now() + 20 * DAY, tier: null });
  const rep = async (co: { id: string }, tag: string) => { w(`DELETE FROM "RateLimit"`); const c = await mk(b); const p = await c.newPage(); const id = await signup(p, `Yetkili ${tag} ${ts}`, `pk-${tag}-${ts}@example.com`); w('UPDATE "User" SET "companyId" = ? WHERE id = ?', co.id, id); return { c, p, id }; };
  const std = await rep(STD, "std"), pro = await rep(PRO, "pro"), kur = await rep(KUR, "kur"), free = await rep(FREE, "free"), leg = await rep(LEG, "leg");
  w(`DELETE FROM "RateLimit"`); const cu = await mk(b); const pu = await cu.newPage(); const UU = await signup(pu, `Sikayetci Paket ${ts}`, `pk-u-${ts}@example.com`);
  const dsk = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: "tr-TR" }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c; };
  const ca = await mk(b); const pa = await ca.newPage(); await login(pa, ADMIN[0], ADMIN[1]);

  // 0) Kayıt sonrası "Hoş geldin" adımı (paketler + atla düğmesi)
  {
    w(`DELETE FROM "RateLimit"`); const cw = await mk(b); const p = await cw.newPage();
    await go(p, "/kayit");
    await p.fill('input[name="name"]', `Yeni Uye ${ts}`); await p.fill('input[name="email"]', `pk-new-${ts}@example.com`); await p.fill('input[name="password"]', "TestSifre123");
    await p.check('input[name="kvkk"]'); await p.click('main button[type="submit"]');
    await p.waitForURL((u) => u.pathname === "/hosgeldin");
    await p.waitForLoadState("networkidle");
    chk("Kayıt sonrası /hosgeldin açılır", true);
    const txt = await p.locator('[data-testid="welcome-page"]').innerText();
    chk("Hoş geldin: ad + ücretsiz üyelik", /Hoş geldin, Yeni/.test(txt) && /ücretsiz/.test(txt));
    chk("Hoş geldin: Mavi tik 99 TL/ay bölümü", (await p.locator('[data-testid="promo-member"]').count()) === 1 && /99 TL/.test(await p.locator('[data-testid="promo-bluetick-price"]').innerText()));
    chk("Hoş geldin: 'Firma mısın?' + 3 firma paketi", /Firma mısın\?/.test(txt) && (await p.locator('[data-testid^="promo-plan-"]').count()) === 3 && (await p.locator('[data-testid="promo-plans-link"]').getAttribute("href")) === "/paketler");
    chk("Hoş geldin: 'Daha sonra / Devam et' düğmesi", /Daha sonra \/ Devam et/.test(await p.locator('[data-testid="welcome-continue"]').innerText()));
    await p.screenshot({ path: `${OUT}/05-hosgeldin-mobil-${SUF}.png`, fullPage: true });
    const cwd = await dsk(); const pd = await cwd.newPage();
    await go(pd, "/giris"); await pd.fill('input[name="email"]', `pk-new-${ts}@example.com`); await pd.fill('input[name="password"]', "TestSifre123"); await pd.click('main button[type="submit"]'); await pd.waitForURL((u) => u.pathname !== "/giris");
    await go(pd, "/hosgeldin"); await pd.screenshot({ path: `${OUT}/06-hosgeldin-masaustu-${SUF}.png`, fullPage: true });
    await p.click('[data-testid="welcome-continue"]');
    await p.waitForURL((u) => /^\/(profil|dogrula-bekleniyor)$/.test(u.pathname));
    chk("Devam et engellemez: profil/doğrulama sayfasına gider", true, new URL(p.url()).pathname);
    await go(p, "/profil#paketler");
    chk("Profilde 'Paketler' kartı (mavi tik + 3 firma paketi)", (await p.locator('#paketler').count()) === 1 && (await p.locator('[data-testid="package-promo"] [data-testid^="promo-plan-"]').count()) === 3 && (await p.locator('[data-testid="promo-bluetick-link"]').count()) === 1);
    await p.locator('#paketler').scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${OUT}/07-profil-paketler-mobil-${SUF}.png` });
    await cwd.close(); await cw.close();
  }

  // 1) /paketler (anonim): varsayılanlar, toggle, Yakında
  const cd = await dsk(); const pd = await cd.newPage();
  await go(pd, "/paketler");
  const nm = async (p: typeof pd, t: string) => (await p.locator(`[data-testid="plan-name-${t}"]`).first().innerText()).trim();
  chk("3 paket: Standart / Profesyonel / Kurumsal", (await nm(pd, "STANDART")) === "Standart" && (await nm(pd, "PROFESYONEL")) === "Profesyonel" && (await nm(pd, "KURUMSAL")) === "Kurumsal" && (await pd.locator('[data-testid="plan-cards"] > article').count()) === 3);
  const price = async (p: typeof pd, t: string) => (await p.locator(`[data-testid="plan-price-${t}"]`).innerText()).replace(/\s/g, " ");
  chk("Aylık varsayılanlar 299 / 499 / 1.499 TL", (await price(pd, "STANDART")) === "299 TL" && (await price(pd, "PROFESYONEL")) === "499 TL" && (await price(pd, "KURUMSAL")) === "1.499 TL");
  chk("Yalnızca ortadaki kart 'En popüler'", (await pd.locator('[data-testid="plan-popular"]').count()) === 1 && (await pd.locator('[data-testid="plan-PROFESYONEL"] [data-testid="plan-popular"]').count()) === 1);
  chk("Ücretsiz paket / deneme yok", !/(^|\D)0 TL|ücretsiz paket|ücretsiz deneme/i.test(await pd.locator('[data-testid="plan-cards"]').innerText()));
  const ys = await Promise.all(["STANDART", "PROFESYONEL", "KURUMSAL"].map(async (t) => (await pd.locator(`[data-testid="plan-PROFESYONEL"]`).count(), (await pd.locator(`[data-testid="plan-${t}"]`).boundingBox())!.y)));
  chk("Masaüstü: üç kart yan yana", Math.abs(ys[0] - ys[2]) < 30);
  chk("Shopier bağlantısı yokken 'Yakında' + 'Bize ulaşın' (kırık bağlantı yok)", (await pd.locator('[data-testid^="plan-soon-"]').count()) === 3 && (await pd.locator('[data-testid^="plan-contact-"]').count()) === 3 && (await pd.locator('[data-testid^="plan-cta-"]').count()) === 0);
  await pd.screenshot({ path: `${OUT}/01-paketler-masaustu-${SUF}.png`, fullPage: true });
  await pd.click('[data-testid="period-yearly"]');
  chk("Yıllık: 2.990 / 4.990 / 14.990 TL (10 × aylık, '2 ay bedava')", (await price(pd, "STANDART")) === "2.990 TL" && (await price(pd, "PROFESYONEL")) === "4.990 TL" && (await price(pd, "KURUMSAL")) === "14.990 TL" && /2 ay bedava/.test(await pd.locator('[data-testid="period-toggle"]').innerText()));
  await pd.screenshot({ path: `${OUT}/02-paketler-yillik-masaustu-${SUF}.png`, fullPage: true });
  const cm = await mk(b); const pm = await cm.newPage();
  await go(pm, "/paketler");
  const ym = await Promise.all(["STANDART", "PROFESYONEL", "KURUMSAL"].map(async (t) => (await pm.locator(`[data-testid="plan-${t}"]`).boundingBox())!.y));
  chk("Mobil: kartlar alt alta", ym[0] < ym[1] && ym[1] < ym[2] && ym[1] - ym[0] > 300);
  chk("Mobil: yatay taşma yok", await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await pm.screenshot({ path: `${OUT}/03-paketler-mobil-${SUF}.png`, fullPage: true });
  chk("Üst menü ve alt bilgide Paketler bağlantısı", (await pd.locator('[data-testid="nav-paketler"]').count()) === 1 && (await pd.locator('footer a[href="/paketler"]').count()) === 1);
  chk("Mavi tik ayrı ve aynı: /mavi-tik 99 TL", /99 TL/.test(await (async () => { await go(pm, "/mavi-tik"); return pm.locator("main").innerText(); })()));

  // 2) Yönetim: paket ayarları (ad, fiyat, bağlantılar)
  await go(pa, "/admin?sekme=firmapremium");
  chk("Admin: 'Firma paketleri' sekmesi + 3 paket formu", /Firma paketleri/.test(await pa.locator("main").innerText()) && (await pa.locator('[data-testid^="plan-form-"]').count()) === 3);
  const save = async (t: string, o: { name?: string; priceM?: string; priceY?: string; urlM?: string; urlY?: string }) => {
    if (o.name != null) await pa.fill(`[data-testid="plan-name-${t}"]`, o.name);
    if (o.priceM != null) await pa.fill(`[data-testid="plan-priceM-${t}"]`, o.priceM);
    if (o.priceY != null) await pa.fill(`[data-testid="plan-priceY-${t}"]`, o.priceY);
    if (o.urlM != null) await pa.fill(`[data-testid="plan-urlM-${t}"]`, o.urlM);
    if (o.urlY != null) await pa.fill(`[data-testid="plan-urlY-${t}"]`, o.urlY);
    await post(pa, () => pa.locator(`[data-testid="plan-save-${t}"]`).click());
  };
  await save("STANDART", { urlM: "https://kotu.example.com/x" });
  chk("Shopier dışı bağlantı reddedilir", (await pa.locator('[data-testid="firmpremium-admin-err"]').count()) === 1 && !q(`SELECT 1 FROM "Setting" WHERE key='plan_STANDART_urlM'`).length);
  await save("STANDART", { urlM: "https://www.shopier.com/std-aylik", urlY: "https://www.shopier.com/std-yillik" });
  await save("PROFESYONEL", { urlM: "https://www.shopier.com/pro-aylik", urlY: "https://www.shopier.com/pro-yillik" });
  await save("KURUMSAL", { priceM: "1599", priceY: "15990", urlM: "https://www.shopier.com/kur-aylik" });
  chk("Ayarlar kaydedildi (Kurumsal 1599 / 15990, yıllık bağlantı boş)", q(`SELECT value FROM "Setting" WHERE key='plan_KURUMSAL_priceM'`)[0]?.value === "1599" && q(`SELECT value FROM "Setting" WHERE key='plan_KURUMSAL_priceY'`)[0]?.value === "15990" && !q(`SELECT 1 FROM "Setting" WHERE key='plan_KURUMSAL_urlY'`).length);
  const cdA = await dsk(); const pda = await cdA.newPage(); await login(pda, ADMIN[0], ADMIN[1]);
  await go(pda, "/admin?sekme=firmapremium"); await pda.screenshot({ path: `${OUT}/04-admin-firma-paketleri-masaustu-${SUF}.png`, fullPage: true });
  await go(pa, "/admin?sekme=firmapremium"); await pa.screenshot({ path: `${OUT}/04b-admin-firma-paketleri-mobil-${SUF}.png`, fullPage: true });
  await go(pd, "/paketler");
  chk("Kartlar yönetimden değişti (Kurumsal 1.599 TL; bağlantılı paketlerde 'Paketi seç')", (await price(pd, "KURUMSAL")) === "1.599 TL" && (await pd.locator('[data-testid="plan-cta-STANDART"]').getAttribute("href")) === "/firma-premium?paket=standart&donem=aylik");
  await pd.click('[data-testid="period-yearly"]');
  chk("Yıllık bağlantısı olmayan paket 'Yakında' gösterir", (await pd.locator('[data-testid="plan-soon-KURUMSAL"]').count()) === 1 && (await pd.locator('[data-testid="plan-cta-STANDART"]').getAttribute("href")) === "/firma-premium?paket=standart&donem=yillik" && (await price(pd, "KURUMSAL")) === "15.990 TL");

  // 3) Başvuru akışı: Standart yıllık
  await go(std.p, "/firma-premium?paket=standart&donem=yillik");
  chk("Başvuru sayfası: Standart · 2.990 TL / yıl, Shopier yıllık bağlantı", (await std.p.locator('[data-testid="firmpremium-planname"]').innerText()) === "Standart" && (await std.p.locator('[data-testid="firmpremium-price"]').innerText()) === "2.990 TL" && (await std.p.locator('[data-testid="firmpremium-buy"]').getAttribute("href")) === "https://www.shopier.com/std-yillik");
  chk("Gizli alanlar paket + dönem", (await std.p.locator('input[name="plan"]').inputValue()) === "STANDART" && (await std.p.locator('input[name="period"]').inputValue()) === "YEARLY");
  await std.p.fill('input[name="orderNo"]', `STD${ts}`);
  await post(std.p, () => std.p.click('[data-testid="firmpremium-form"] button[type="submit"]'));
  const rq = q('SELECT planTier, period, status FROM "FirmPremiumRequest" WHERE orderNo = ?', `STD${ts}`)[0];
  chk("Başvuru kaydı: STANDART / YEARLY / PENDING", rq?.planTier === "STANDART" && rq?.period === "YEARLY" && rq?.status === "PENDING");
  await go(pro.p, "/firma-premium?paket=profesyonel&donem=aylik");
  await pro.p.fill('input[name="orderNo"]', `PRO${ts}`);
  await post(pro.p, () => pro.p.click('[data-testid="firmpremium-form"] button[type="submit"]'));
  await go(pa, "/admin?sekme=firmapremium");
  const it = pa.locator('[data-testid="firmpremium-item"]', { hasText: STD.name });
  chk("Admin: başvuruda paket + dönem + tutar", /Standart · Yıllık · 2\.990 TL/.test(await it.locator('[data-testid="firmpremium-plan"]').innerText()) && /\+365 gün/.test(await it.locator('[data-testid="firmpremium-approve"]').innerText()));
  await post(pa, () => it.locator('[data-testid="firmpremium-approve"]').click());
  const cs = q('SELECT premiumUntil, planTier FROM "Company" WHERE id = ?', STD.id)[0];
  chk("Standart yıllık onay: +365 gün, planTier STANDART", Math.abs(Date.parse(String(cs.premiumUntil)) - (Date.now() + 365 * DAY)) < 3600000 && cs.planTier === "STANDART");
  chk("Onay bildirimi paket adını içerir", /Standart/.test(String(q(`SELECT title FROM Notification WHERE type='FIRM_PREMIUM_APPROVED' AND userId = ?`, std.id)[0]?.title)));
  await post(pa, () => pa.locator('[data-testid="firmpremium-item"]', { hasText: PRO.name }).locator('[data-testid="firmpremium-approve"]').click());
  const cp = q('SELECT premiumUntil, planTier FROM "Company" WHERE id = ?', PRO.id)[0];
  chk("Profesyonel aylık onay: +30 gün, planTier PROFESYONEL", Math.abs(Date.parse(String(cp.premiumUntil)) - (Date.now() + 30 * DAY)) < 3600000 && cp.planTier === "PROFESYONEL");
  await go(pa, "/admin?sekme=firmapremium");
  await pa.fill('[data-testid="firmpremium-grant"] input[name="slug"]', KUR.slug); await pa.selectOption('[data-testid="grant-tier"]', "KURUMSAL");
  await post(pa, () => pa.locator('[data-testid="firmpremium-grant"] button').click());
  chk("Manuel verme: Kurumsal", q('SELECT planTier FROM "Company" WHERE id = ?', KUR.id)[0].planTier === "KURUMSAL");
  chk("Mevcut paket CTA'sı 'Mevcut paketiniz' (giriş yapmış firma)", (await (async () => { await go(pro.p, "/paketler"); return pro.p.locator('[data-testid="plan-cta-PROFESYONEL"]').innerText(); })()).includes("Mevcut paketiniz"));

  // 4) Firma sayfaları: rozetler, vurgu
  const pv = (await mk(b)).newPage(); const v = await pv;
  const badge = async (co: { slug: string }) => { await go(v, `/firma/${co.slug}`); const el = v.locator('[data-testid="firm-header"] [data-testid="premium-badge"]'); return { n: await el.count(), tier: await el.getAttribute("data-tier").catch(() => null), txt: (await el.innerText().catch(() => "")).trim(), ring: await v.locator('[data-testid="firm-header"]').evaluate((e) => e.className.includes("ring-violet-200")) }; };
  const bS = await badge(STD), bP = await badge(PRO), bK = await badge(KUR), bL = await badge(LEG), bF = await badge(FREE);
  chk("Standart: 'Doğrulanmış firma' rozeti, vurgu yok", bS.tier === "STANDART" && /Doğrulanmış firma/.test(bS.txt) && !bS.ring);
  chk("Profesyonel: rozet + vurgulu sayfa", bP.tier === "PROFESYONEL" && bP.ring);
  chk("Kurumsal: rozet", bK.tier === "KURUMSAL" && /Kurumsal firma/.test(bK.txt) && bK.ring);
  chk("Eski Premium firma (planTier NULL) = Profesyonel", bL.tier === "PROFESYONEL" && bL.ring);
  chk("Paketsiz firmada rozet yok", bF.n === 0);
  chk("Firma sayfasında 'Firmanı yönet / Paketler' bağlantısı", (await v.locator('[data-testid="firm-packages-link"]').getAttribute("href")) === "/paketler");
  await go(v, `/firma/${KUR.slug}`); await v.screenshot({ path: `${OUT}/10-firma-sayfasi-kurumsal-mobil-${SUF}.png` });

  // 5) Panel: pakete göre özellikler
  const has = async (p: typeof v, ...ids: string[]) => Promise.all(ids.map(async (i) => (await p.locator(`[data-testid="${i}"]`).count()) > 0));
  await go(std.p, "/firma-paneli");
  const sP = await has(std.p, "premium-basics", "upgrade-hint", "premium-stats", "premium-templates", "kurumsal-tools");
  chk("Standart paneli: özellikler + yükseltme önerisi; istatistik/şablon/kurumsal araç yok", sP[0] && sP[1] && !sP[2] && !sP[3] && !sP[4]);
  await std.p.screenshot({ path: `${OUT}/08-firma-paneli-standart-mobil-${SUF}.png`, fullPage: true });
  const png = fs.readFileSync("scripts/fixtures-test-kapak.png");
  const rc = await std.p.request.post(`${BASE}/api/firma-kapak`, { data: png, headers: { "content-type": "application/octet-stream" } });
  chk("Standart: kapak görseli yükleyebilir (403 değil)", rc.status() !== 403, String(rc.status()));
  await go(pro.p, "/firma-paneli");
  const pP = await has(pro.p, "premium-stats", "premium-templates", "kurumsal-tools", "upgrade-hint");
  chk("Profesyonel paneli: istatistik + şablonlar; kurumsal araç yok", pP[0] && pP[1] && !pP[2] && !pP[3]);
  await go(leg.p, "/firma-paneli");
  chk("Eski Premium firma: Profesyonel özellikleri korunur", (await has(leg.p, "premium-stats", "premium-templates"))[0]);
  // Kurumsal 5+ şikayetli firmalarla karşılaştırma
  for (let i = 0; i < 5; i++) mkComplaint(`pkc-k${i}-${ts}`, `Kurumsal test sikayet ${i} ${ts}`, UU, { companyId: KUR.id, ageH: 40 + i });
  mkComplaint(`pkc-inj-${ts}`, `=HYPERLINK("http://x") test ${ts}`, UU, { companyId: KUR.id, ageH: 5 });
  await go(kur.p, "/firma-paneli");
  const kP = await has(kur.p, "kurumsal-tools", "export-csv", "premium-stats", "premium-templates");
  chk("Kurumsal paneli: CSV dışa aktarma + rakip karşılaştırması + Profesyonel özellikleri", kP.every(Boolean) && (await kur.p.locator('[data-testid="benchmark"]').count()) === 1 && /yakında|YAKINDA/.test(await kur.p.locator('[data-testid="kurumsal-tools"]').innerText()));
  chk("Rakip karşılaştırması gerçek veriden (firma sayısı ya da 'yeterli veri yok')", (await kur.p.locator('[data-testid="benchmark"]').innerText()).length > 40);
  await kur.p.locator('[data-testid="kurumsal-tools"]').scrollIntoViewIfNeeded(); await kur.p.screenshot({ path: `${OUT}/09-firma-paneli-kurumsal-araclar-mobil-${SUF}.png` });
  const ex = await kur.p.request.get(`${BASE}/api/firma-export`);
  const csv = await ex.text();
  chk("CSV: 200, UTF-8 BOM, başlık satırı, şikayetler", ex.status() === 200 && /text\/csv/.test(ex.headers()["content-type"] ?? "") && csv.charCodeAt(0) === 0xfeff && /Şikayet no/.test(csv) && csv.includes(`Kurumsal test sikayet 0 ${ts}`));
  chk("CSV: formül enjeksiyonu engellenir, şikayetçi bilgisi yok", csv.includes(`"'=HYPERLINK`) && !csv.includes(`pk-u-${ts}`) && !csv.includes("127.0.0.1") && !csv.includes("Sikayetci Paket"));
  chk("CSV: yalnızca kendi firmasının şikayetleri", !csv.includes(`${STD.id}`));
  chk("Standart CSV alamaz (403), anonim 401", (await std.p.request.get(`${BASE}/api/firma-export`)).status() === 403 && (await v.request.get(`${BASE}/api/firma-export`)).status() === 401);
  chk("Cron ucu anahtarsız 401", (await v.request.post(`${BASE}/api/cron/aylik-ozet`)).status() === 401);

  // 6) Yeni şikayet bildirimi: yalnızca paketli firmaya anında
  mkComplaint(`pkc-n1-${ts}`, `Bildirim testi standart ${ts}`, UU, { companyId: STD.id, status: "PENDING" });
  mkComplaint(`pkc-n2-${ts}`, `Bildirim testi ucretsiz ${ts}`, UU, { companyId: FREE.id, status: "PENDING" });
  await go(pa, "/admin");
  for (const t of [`Bildirim testi standart ${ts}`, `Bildirim testi ucretsiz ${ts}`]) await post(pa, () => pa.locator("div.card", { hasText: t }).getByRole("button", { name: /Onayla ve yayınla/ }).first().click());
  chk("Standart firmaya anında 'yeni şikayet' bildirimi", q(`SELECT 1 FROM Notification WHERE type='NEW_COMPLAINT' AND userId = ?`, std.id).length === 1);
  chk("Paketsiz firmaya anında bildirim gitmez", q(`SELECT 1 FROM Notification WHERE type='NEW_COMPLAINT' AND userId = ?`, free.id).length === 0);

  // 7) Listelerde ve aramada üst sıra (Profesyonel+)
  await go(v, `/firmalar?q=${ts}`);
  const names = await v.locator('[data-testid="company-card"]').allInnerTexts();
  const idx = (n: string) => names.findIndex((t) => t.includes(n));
  chk("Firma listesi: Profesyonel/Kurumsal/Eski premium üstte, 'Öne çıkan' etiketi", Math.max(idx(PRO.name), idx(KUR.name), idx(LEG.name)) < Math.min(idx(STD.name), idx(FREE.name)) && idx(PRO.name) >= 0 && (await v.locator('[data-testid="top-badge"]').count()) === 3, names.map((t) => t.split("\n")[0]).join(" | "));
  const sug = await (await v.request.get(`${BASE}/api/arama?q=${ts}`)).json();
  const sn = (sug.companies as { name: string }[]).map((c) => c.name);
  chk("Aramada Profesyonel+ üstte", sn.length >= 3 && [PRO.name, KUR.name, LEG.name].every((n) => sn.slice(0, 3).includes(n)), sn.join(" | "));
  await v.screenshot({ path: `${OUT}/11-firmalar-ust-sira-mobil-${SUF}.png`, fullPage: true });

  // 8) Ana sayfa "Güvenilir firmalar" (yalnızca Kurumsal; veri yoksa bölüm yok)
  await go(v, "/");
  const tf = v.locator('[data-testid="trusted-firms"]');
  chk("Ana sayfa vitrini: Kurumsal firma var, Profesyonel/Standart yok, ücretli vitrin notu", (await tf.count()) === 1 && (await tf.innerText()).includes(KUR.name) && !(await tf.innerText()).includes(PRO.name) && !(await tf.innerText()).includes(STD.name) && /ücretli vitrin/.test(await tf.innerText()));
  await tf.scrollIntoViewIfNeeded(); await v.screenshot({ path: `${OUT}/12-anasayfa-guvenilir-firmalar-mobil-${SUF}.png` });
  const kids = q(`SELECT id FROM "Company" WHERE planTier = 'KURUMSAL'`).map((r) => String(r.id));
  w(`UPDATE "Company" SET planTier = 'PROFESYONEL' WHERE planTier = 'KURUMSAL'`); await go(v, "/");
  chk("Kurumsal firma yoksa vitrin bölümü gizlenir (sahte veri yok)", (await v.locator('[data-testid="trusted-firms"]').count()) === 0);
  for (const id of kids) w('UPDATE "Company" SET planTier = ? WHERE id = ?', "KURUMSAL", id);

  // 9) Yenileme uyarısı (3 gün kala)
  await go(pro.p, "/firma-paneli");
  chk("10 gün kala yenileme uyarısı yok", (await pro.p.locator('[data-testid="renewal-banner"]').count()) === 0);
  w('UPDATE "Company" SET premiumUntil = ?, premiumNoticeFor = NULL WHERE id = ?', iso(Date.now() + 2 * DAY), PRO.id);
  await go(pro.p, "/firma-paneli");
  chk("2 gün kala panelde yenileme uyarısı + yenile bağlantısı", (await pro.p.locator('[data-testid="renewal-banner"]').count()) === 1 && /paket=profesyonel/.test((await pro.p.locator('[data-testid="renewal-link"]').getAttribute("href")) ?? ""));
  chk("Süre bitişi bildirimi (3 gün) gönderildi", q(`SELECT 1 FROM Notification WHERE type='FIRM_PREMIUM_EXPIRING' AND userId = ?`, pro.id).length >= 1);
  await pro.p.locator('[data-testid="renewal-banner"]').scrollIntoViewIfNeeded(); await pro.p.screenshot({ path: `${OUT}/13-yenileme-uyarisi-mobil-${SUF}.png` });

  // 10) Aylık özet (yalnızca paketli firmalara, ay başına bir kez)
  await go(pa, "/admin?sekme=firmapremium");
  await post(pa, () => pa.locator('[data-testid="monthly-summary-run"]').click());
  const sm = (uid: string) => q(`SELECT body FROM Notification WHERE type='FIRM_MONTHLY_SUMMARY' AND userId = ?`, uid);
  chk("Aylık özet: Standart/Profesyonel/Kurumsal firmalara gitti, paketsize gitmedi", sm(std.id).length === 1 && sm(pro.id).length === 1 && sm(kur.id).length === 1 && sm(free.id).length === 0, (sm(std.id)[0]?.body as string) ?? "");
  await go(pa, "/admin?sekme=firmapremium");
  await post(pa, () => pa.locator('[data-testid="monthly-summary-run"]').click());
  chk("Aylık özet ikinci çalıştırmada tekrar gitmez", sm(std.id).length === 1 && sm(kur.id).length === 1);

  // 11) Süresi biten paket: özellikler kapanır
  w('UPDATE "Company" SET premiumUntil = ? WHERE id = ?', iso(Date.now() - 1000), STD.id);
  const bS2 = await badge(STD);
  chk("Süresi bitince rozet kalkar", bS2.n === 0);
  await go(std.p, "/firma-paneli");
  chk("Süresi bitince panelde 'Paketleri incele'", (await std.p.locator('[data-testid="premium-teaser"]').count()) === 1 && (await std.p.locator('[data-testid="premium-teaser-link"]').getAttribute("href")) === "/paketler");
  await go(std.p, "/firma-premium");
  chk("Paket seçilmeden /firma-premium → /paketler", new URL(std.p.url()).pathname === "/paketler");

  await b.close(); done();
})();
