import { browser, chk, done, go, iso, mk, mkComplaint, outDir, q, signup, w } from "./e2e-lib";
const OUT = outDir("karne");
(async () => {
  w('DELETE FROM "RateLimit"');
  const b = await browser();
  const ts = Date.now().toString().slice(-6);
  const c1 = await mk(b); const p1 = await c1.newPage();
  const U = await signup(p1, `Karne Test ${ts}`, `karne-${ts}@example.com`);
  const mkCo = (k: string, name: string) => { const id = `co-${k}-${ts}`; w('INSERT INTO "Company" (id,name,nameNorm,slug,claimed,createdAt) VALUES (?,?,?,?,1,?)', id, name, name.toLowerCase(), `${k}-karne-${ts}`, iso(Date.now())); return id; };
  const A = mkCo("a", `Karne İyi Firma ${ts}`), B = mkCo("b", `Karne Az Veri ${ts}`), C = mkCo("c", `Karne Sessiz Firma ${ts}`);
  const now = Date.now();
  // A: 6 şikayet; 4'üne firma cevabı (2, 10, 30, 50 saat sonra → ort. 23 saat), 3'ü çözüldü, puanlar 5,4,4
  const repl = [2, 10, 30, 50];
  for (let i = 0; i < 6; i++) {
    const id = `ka-${i}-${ts}`;
    mkComplaint(id, `Karne şikayeti A${i} ${ts}`, U, { companyId: A, ageH: 100, resolved: i < 3 ? 1 : 0, rating: [5, 4, 4][i] ?? null });
    if (i < 4) w('INSERT INTO "Reply" (id,body,isCompany,ip,createdAt,complaintId,userId,companyId) VALUES (?,?,1,?,?,?,?,?)', `rp-${i}-${ts}`, "Firma cevabı: sizinle iletişime geçiyoruz.", "127.0.0.1", new Date(now - 100 * 3600000 + repl[i] * 3600000).toISOString().replace("Z", "+00:00"), id, U, A);
  }
  // şikayetçinin kendi cevabı (isCompany=0) sayılmaz
  w('INSERT INTO "Reply" (id,body,isCompany,ip,createdAt,complaintId,userId) VALUES (?,?,0,?,?,?,?)', `rpu-${ts}`, "Hâlâ bekliyorum.", "127.0.0.1", iso(now - 99 * 3600000), `ka-5-${ts}`, U);
  for (let i = 0; i < 4; i++) mkComplaint(`kb-${i}-${ts}`, `Karne şikayeti B${i} ${ts}`, U, { companyId: B, ageH: 50 });
  for (let i = 0; i < 5; i++) mkComplaint(`kc-${i}-${ts}`, `Karne şikayeti C${i} ${ts}`, U, { companyId: C, ageH: 50 });
  mkComplaint(`kc-p-${ts}`, `Bekleyen C ${ts}`, U, { companyId: C, status: "PENDING" });

  const cv = await mk(b); const pv = await cv.newPage();
  await go(pv, `/firma/a-karne-${ts}`);
  const sc = pv.locator('[data-testid="scorecard"]');
  const t = (id: string) => sc.locator(`[data-testid="score-${id}"]`).innerText();
  chk("A: not B (71/100), 3,5 yıldız", (await sc.locator('[data-testid="scorecard-grade"]').innerText()) === "B" && /71\/100/.test(await sc.innerText()) && (await sc.locator('[aria-label="5 üzerinden 3,5 yıldız"]').count()) === 1);
  chk("A: cevaplama %67 (4/6)", /%67/.test(await t("response")) && /4\/6/.test(await t("response")));
  chk("A: ort. ilk cevap 23 saat (şikayetçi cevabı sayılmaz)", /23 saat/.test(await t("speed")), await t("speed"));
  chk("A: çözüm %50", /%50/.test(await t("resolution")));
  chk("A: memnuniyet 4,3 / 5 (3 puan)", /4,3 \/ 5/.test(await t("satisfaction")) && /3 puan/.test(await t("satisfaction")));
  chk("Firma sayfası mobilde yatay taşma yok", await pv.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await sc.scrollIntoViewIfNeeded(); await pv.screenshot({ path: `${OUT}/01-firma-karnesi-not-B-mobil-yerel.png` });
  await go(pv, `/firma/b-karne-${ts}`);
  chk("B (4 şikayet): 'Yeterli veri yok', not yok", (await pv.locator('[data-testid="scorecard-insufficient"]').count()) === 1 && (await pv.locator('[data-testid="scorecard-grade"]').count()) === 0 && /şu an 4/.test(await pv.locator('[data-testid="scorecard"]').innerText()));
  chk("B: puan yoksa memnuniyet kutusu gösterilmez", (await pv.locator('[data-testid="score-satisfaction"]').count()) === 0);
  await pv.locator('[data-testid="scorecard"]').scrollIntoViewIfNeeded(); await pv.screenshot({ path: `${OUT}/02-yeterli-veri-yok-mobil-yerel.png` });
  await go(pv, `/firma/c-karne-${ts}`);
  chk("C (5 şikayet, hiç cevap yok; bekleyen sayılmaz): not E", (await pv.locator('[data-testid="scorecard-grade"]').innerText()) === "E" && /%0/.test(await pv.locator('[data-testid="score-response"]').innerText()) && (await pv.locator('[data-testid="score-total"]').innerText()).startsWith("5"));
  await go(pv, "/siralamalar");
  const kb = pv.locator('[data-testid="rank-karne"]');
  const names = await kb.locator("li").allInnerTexts();
  const ia = names.findIndex((n) => n.includes(`Karne İyi Firma ${ts}`)), ic = names.findIndex((n) => n.includes(`Karne Sessiz Firma ${ts}`));
  chk("Sıralamalar: 'En iyi firma karnesi' A üstte, C altta, B yok", ia >= 0 && (ic === -1 || ia < ic) && !names.some((n) => n.includes(`Karne Az Veri ${ts}`)), JSON.stringify(names.map((n) => n.split("\n").join(" ")).slice(0, 5)));
  const rowA = kb.locator("li", { hasText: `Karne İyi Firma ${ts}` });
  chk("Sıralamalar: not rozeti + puan", (await rowA.locator('[data-testid="grade-chip"]').innerText()) === "B" && /71\/100/.test(await rowA.innerText()));
  const mc = pv.locator('[data-testid="rank-en-cok-sikayet"] li', { hasText: `Karne Az Veri ${ts}` });
  chk("Diğer listelerde yeterli verisi olmayan firmada not rozeti yok", (await mc.count()) === 0 || (await mc.locator('[data-testid="grade-chip"]').count()) === 0);
  chk("Mobilde yatay taşma yok", await pv.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await kb.scrollIntoViewIfNeeded(); await pv.screenshot({ path: `${OUT}/03-siralamalar-karne-mobil-yerel.png` });
  console.log("db A:", JSON.stringify(q('SELECT COUNT(*) n FROM "Complaint" WHERE companyId = ?', A)));
  await b.close(); done();
})();
