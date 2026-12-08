import { ADMIN, BASE, browser, chk, done, go, iso, login, mk, mkComplaint, outDir, post, q, signup, w } from "./e2e-lib";
import fs from "node:fs";
const OUT = outDir("firma-premium");
(async () => {
  w('DELETE FROM "RateLimit"');
  w(`DELETE FROM "Setting" WHERE "key" IN ('firmShopierUrl', 'firmPremiumPrice') OR "key" LIKE 'plan\\_%' ESCAPE '\\'`); // yerel: varsayılanları test et
  const b = await browser();
  const ts = Date.now().toString().slice(-6);
  const CO = `fpco-${ts}`, SLUG = `premium-test-${ts}`, NAME = `Premium Test Firma ${ts}`;
  w('INSERT INTO "Company" (id,name,nameNorm,slug,claimed,createdAt) VALUES (?,?,?,?,1,?)', CO, NAME, NAME.toLowerCase(), SLUG, iso(Date.now()));
  const CO2 = `fpco2-${ts}`; w('INSERT INTO "Company" (id,name,nameNorm,slug,claimed,createdAt) VALUES (?,?,?,?,1,?)', CO2, `Ücretsiz Firma ${ts}`, "ucretsiz", `ucretsiz-${ts}`, iso(Date.now()));
  const cf = await mk(b); const pf = await cf.newPage();
  const UF = await signup(pf, `Firma Yetkilisi ${ts}`, `fp-${ts}@example.com`);
  w('UPDATE "User" SET "companyId" = ? WHERE id = ?', CO, UF);
  const cu = await mk(b); const pu = await cu.newPage();
  const UU = await signup(pu, `Sikayetci Uye ${ts}`, `fpu-${ts}@example.com`);
  const C1 = `fpc-${ts}`; mkComplaint(C1, `Premium firma test şikayeti ${ts}`, UU, { companyId: CO, ageH: 30, anon: 1 });
  mkComplaint(`fpc2-${ts}`, `İkinci test şikayeti ${ts}`, UU, { companyId: CO, ageH: 200 });

  // 1) Tanıtım sayfası: varsayılan 499 TL, Shopier yoksa "Yakında"
  const cv = await mk(b); const pv = await cv.newPage();
  await go(pv, "/firma-premium?paket=profesyonel&donem=aylik");
  chk("Fiyat varsayılan 499 TL, giriş düğmesi", (await pv.locator('[data-testid="firmpremium-price"]').innerText()) === "499 TL" && (await pv.locator('[data-testid="firmpremium-login"]').count()) === 1);
  chk("Yasal not: otomatik yenilenmez", /Abonelik otomatik yenilenmez; süre bitince yeniden ödeme gerekir\./.test(await pv.locator('[data-testid="firmpremium-legal"]').innerText()));
  await pv.screenshot({ path: `${OUT}/01-firma-premium-tanitim-mobil-yerel.png`, fullPage: true });
  await go(pu, "/firma-premium?paket=profesyonel&donem=aylik");
  chk("Firma hesabı olmayan üye başvuramaz", (await pu.locator('[data-testid="firmpremium-notfirm"]').count()) === 1 && (await pu.locator('[data-testid="firmpremium-form"]').count()) === 0);
  await go(pf, "/firma-premium?paket=profesyonel&donem=aylik");
  chk("Firma: Shopier yokken 'Yakında' + form yok", (await pf.locator('[data-testid="firmpremium-buy-soon"]').isDisabled()) && (await pf.locator('[data-testid="firmpremium-form"]').count()) === 0);

  // 2) Yönetici: fiyat + Shopier
  const ca = await mk(b); const pa = await ca.newPage();
  await login(pa, ADMIN[0], ADMIN[1]);
  await go(pa, "/admin?sekme=firmapremium");
  await pa.fill('[data-testid="plan-urlM-PROFESYONEL"]', "https://kotu-site.example.com/odeme");
  await post(pa, () => pa.locator('[data-testid="plan-save-PROFESYONEL"]').click());
  chk("Shopier dışı bağlantı reddedilir", (await pa.locator('[data-testid="firmpremium-admin-err"]').count()) === 1);
  await pa.fill('[data-testid="plan-urlM-PROFESYONEL"]', "https://www.shopier.com/ShowProductNew/products.php?id=999");
  await pa.fill('[data-testid="plan-priceM-PROFESYONEL"]', "549");
  await post(pa, () => pa.locator('[data-testid="plan-save-PROFESYONEL"]').click());
  chk("Fiyat + bağlantı kaydedildi (mavi tikten ayrı anahtarlar)", q(`SELECT value FROM "Setting" WHERE key='plan_PROFESYONEL_priceM'`)[0]?.value === "549" && !!q(`SELECT value FROM "Setting" WHERE key='plan_PROFESYONEL_urlM'`)[0]?.value);
  await pa.screenshot({ path: `${OUT}/05-admin-premium-firma-sekmesi-yerel.png`, fullPage: true });

  // 3) Firma başvurusu
  await go(pf, "/firma-premium?paket=profesyonel&donem=aylik");
  chk("Firma: 549 TL + Shopier düğmesi yeni sekmede", (await pf.locator('[data-testid="firmpremium-price"]').innerText()) === "549 TL" && (await pf.locator('[data-testid="firmpremium-buy"]').getAttribute("target")) === "_blank");
  await pf.fill('input[name="orderNo"]', "x");
  await pf.locator('input[name="orderNo"]').evaluate((e) => e.removeAttribute("minlength"));
  await post(pf, () => pf.click('[data-testid="firmpremium-form"] button[type="submit"]'));
  chk("Geçersiz sipariş no reddedilir (form alanları korunur)", /sipariş numarasını/.test(await pf.locator("main").innerText()) && (await pf.inputValue('input[name="payerName"]')) === NAME);
  await pf.fill('input[name="orderNo"]', `FP${ts}`);
  await pf.screenshot({ path: `${OUT}/02-odemeyi-yaptim-formu-mobil-yerel.png`, fullPage: true });
  await post(pf, () => pf.click('[data-testid="firmpremium-form"] button[type="submit"]'));
  chk("Başvuru alındı", (await pf.locator('[data-testid="firmpremium-ok"], [data-testid="firmpremium-pending"]').count()) === 1 && q('SELECT status FROM "FirmPremiumRequest" WHERE "orderNo" = ?', `FP${ts}`)[0]?.status === "PENDING");
  await go(pf, "/firma-premium?paket=profesyonel&donem=aylik");
  chk("Bekleyen başvuru gösterilir, ikinci form yok", (await pf.locator('[data-testid="firmpremium-pending"]').count()) === 1);

  // 4) Onay
  await go(pa, "/admin?sekme=firmapremium");
  const item = pa.locator('[data-testid="firmpremium-item"]', { hasText: NAME });
  chk("Admin: bekleyen başvuru", (await item.count()) === 1);
  await post(pa, () => item.locator('[data-testid="firmpremium-approve"]').click());
  const until = Date.parse(String(q('SELECT premiumUntil FROM "Company" WHERE id = ?', CO)[0].premiumUntil));
  chk("Onay: premium +30 gün", Math.abs(until - (Date.now() + 30 * 86400000)) < 3600000);
  chk("Firma üyesine bildirim", q(`SELECT 1 FROM Notification WHERE type='FIRM_PREMIUM_APPROVED' AND userId = ?`, UF).length === 1);

  // 5) Firma sayfası rozeti (ücretsiz ✔ ile birlikte, ayrı)
  await go(pv, `/firma/${SLUG}`);
  chk("Firma sayfası: 'Premium firma' rozeti + ücretsiz ✔ ayrı", (await pv.locator('[data-testid="firm-header"] [data-testid="premium-badge"]').count()) === 1 && /✔ Onaylı firma hesabı/.test(await pv.locator('[data-testid="firm-header"]').innerText()));
  await go(pv, `/firma/ucretsiz-${ts}`);
  chk("Ücretsiz onaylı firmada premium rozeti yok", (await pv.locator('[data-testid="premium-badge"]').count()) === 0);

  // 6) Firma paneli: istatistik, kapak, şablon
  await go(pf, "/firma-paneli");
  chk("Panel: istatistik paneli + 8 haftalık grafik + bekleyen şikayetler", (await pf.locator('[data-testid="premium-stats"]').count()) === 1 && (await pf.locator('[data-testid="premium-trend"] > div').count()) === 8 && (await pf.locator('[data-testid="premium-waiting"] li').count()) === 2);
  const png = fs.readFileSync("scripts/fixtures-test-kapak.png");
  await Promise.all([pf.waitForResponse((r) => r.url().includes("/api/firma-kapak") && r.request().method() === "POST"), pf.setInputFiles("#firm-cover-upload-file", { name: "kapak.png", mimeType: "image/png", buffer: png })]);
  await pf.waitForTimeout(1500);
  const ck = q('SELECT coverKey FROM "Company" WHERE id = ?', CO)[0].coverKey;
  chk("Kapak yüklendi", !!ck);
  await pf.fill('[data-testid="template-new"] input[name="title"]', "Kargo gecikmesi");
  await pf.fill('[data-testid="template-new"] textarea[name="body"]', "{musteri}, yaşadığınız gecikme için özür dileriz. Siparişinizi kontrol edip 24 saat içinde dönüş yapacağız. – {firma}");
  await post(pf, () => pf.locator('[data-testid="template-new"] button').click());
  chk("Şablon kaydedildi", (await pf.locator('[data-testid="template-item"]').count()) === 1 && /Şablon kaydedildi/.test(await pf.locator('[data-testid="template-msg"]').innerText()));
  await pf.locator('[data-testid="premium-stats"]').scrollIntoViewIfNeeded();
  await pf.screenshot({ path: `${OUT}/03-firma-paneli-istatistik-mobil-yerel.png` });
  await pf.locator('[data-testid="premium-templates"]').scrollIntoViewIfNeeded();
  await pf.screenshot({ path: `${OUT}/04-cevap-sablonlari-mobil-yerel.png` });

  // 7) Şikayette şablondan cevap + vurgulu resmi cevap
  await go(pf, `/sikayet/${C1}`);
  await pf.selectOption('[data-testid="reply-template"]', { label: "Kargo gecikmesi" });
  const txt = await pf.inputValue('[data-testid="reply-form"] textarea[name="body"]');
  chk("Şablon eklendi, yer tutucular dolduruldu (isim yok)", txt.startsWith("Değerli müşterimiz, yaşadığınız gecikme") && txt.endsWith(`– ${NAME}`) && !txt.includes("Sikayetci"));
  await post(pf, () => pf.click('[data-testid="reply-form"] button[type="submit"]'));
  await go(pv, `/sikayet/${C1}`);
  chk("Herkese: vurgulu 'Resmi firma cevabı' + rozet", (await pv.locator('[data-testid="reply-premium"]').count()) === 1 && /Resmi firma cevabı/.test((await pv.locator('[data-testid="reply-premium"]').textContent()) ?? ""));
  chk("Anonim şikayette şikayetçi adı görünmez", !(await pv.locator("main").innerText()).includes("Sikayetci Uye"));
  await pv.locator('[data-testid="reply-premium"]').scrollIntoViewIfNeeded();
  await pv.screenshot({ path: `${OUT}/06-vurgulu-resmi-cevap-mobil-yerel.png` });
  await go(pv, `/firma/${SLUG}`);
  chk("Firma sayfasında kapak görseli", (await pv.locator('[data-testid="firm-cover"]').count()) === 1 && (await pv.locator('[data-testid="firm-cover"]').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)));
  await pv.screenshot({ path: `${OUT}/07-firma-sayfasi-kapak-rozet-mobil-yerel.png` });

  // 8) Öncelikli destek
  await go(pf, "/destek");
  chk("Destek: premium firma adına yazabilir", (await pf.locator('[data-testid="support-firm"]').count()) === 1);
  await pf.fill('input[name="subject"]', `Fatura sorusu ${ts}`); await pf.fill('textarea[name="message"]', "Premium paket faturamızı nasıl alabiliriz?");
  await post(pf, () => pf.locator('main form button[type="submit"]').click());
  await go(pa, "/admin?sekme=destek");
  const st = pa.locator('[data-testid="support-item"]', { hasText: `Fatura sorusu ${ts}` });
  chk("Admin destek: premium firma etiketi, üst sırada", (await st.locator('[data-testid="support-firm-tag"]').count()) === 1 && (await pa.locator('[data-testid="support-item"]').first().innerText()).includes("Profesyonel firma"));

  // 9) Kaldırma → özellikler kapanır
  await go(pa, "/admin?sekme=firmapremium");
  await post(pa, () => pa.locator('[data-testid="firmpremium-active-row"]', { hasText: NAME }).locator('[data-testid="firmpremium-revoke"]').click());
  await go(pv, `/firma/${SLUG}`);
  chk("Kaldırınca rozet ve kapak gizlenir", (await pv.locator('[data-testid="premium-badge"]').count()) === 0 && (await pv.locator('[data-testid="firm-cover"]').count()) === 0);
  await go(pf, "/firma-paneli");
  chk("Panel: tanıtım kartına döner", (await pf.locator('[data-testid="premium-teaser"]').count()) === 1 && (await pf.locator('[data-testid="premium-templates"]').count()) === 0);
  const r = await pf.request.post(`${BASE}/api/firma-kapak`, { data: png, headers: { "content-type": "application/octet-stream" } });
  chk("Premium yokken kapak API 403", r.status() === 403);
  await b.close(); done();
})();
