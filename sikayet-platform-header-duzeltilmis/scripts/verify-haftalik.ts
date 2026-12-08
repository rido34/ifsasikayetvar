import { BASE, browser, chk, done, go, iso, mk, mkComplaint, outDir, q, signup, w } from "./e2e-lib";
import fs from "node:fs";
const OUT = outDir("haftalik");
(async () => {
  w('DELETE FROM "RateLimit"');
  const b = await browser();
  const ts = Date.now().toString().slice(-6);
  const c1 = await mk(b); const p1 = await c1.newPage();
  const U = await signup(p1, `Haftalik Test ${ts}`, `hft-${ts}@example.com`);
  // 2025-10. hafta: 3 Mart 2025 Pzt 00:00 TR (= 2 Mart 21:00Z) – 9 Mart 2025 Pzr 23:59 TR
  const WEEK = "2025-10";
  w(`UPDATE "Complaint" SET "approvedAt" = NULL, "status" = 'REJECTED' WHERE "title" LIKE 'Haftalık test%'`); // önceki çalıştırmalar (yerel)
  const mkCo = (k: string, name: string) => { const id = `hco-${k}-${ts}`; w('INSERT INTO "Company" (id,name,nameNorm,slug,claimed,createdAt) VALUES (?,?,?,?,0,?)', id, name, name.toLowerCase(), `${k}-hafta-${ts}`, iso(Date.now())); return id; };
  const A = mkCo("a", `Hafta Birinci ${ts}`), B = mkCo("b", `Hafta İkinci ${ts}`), C = mkCo("c", `Hafta Üçüncü ${ts}`);
  let n = 0;
  const add = (co: string, at: string, status = "APPROVED", meToo = 0, fmt: "Z" | "+00:00" = "Z") => {
    const id = `hf-${n++}-${ts}`;
    mkComplaint(id, `Haftalık test ${n} ${ts}`, U, { companyId: co, status });
    const v = fmt === "Z" ? at : at.replace("Z", "+00:00");
    w('UPDATE "Complaint" SET "approvedAt" = ?, "createdAt" = ?, "meTooCount" = ? WHERE id = ?', status === "APPROVED" ? v : null, v, meToo, id);
    return id;
  };
  add(A, "2025-03-03T08:00:00.000Z"); add(A, "2025-03-05T10:00:00.000Z", "APPROVED", 4, "+00:00"); add(A, "2025-03-09T20:30:00.000Z"); // Pazar 23:30 TR → bu hafta
  add(B, "2025-03-02T21:00:00.000Z"); add(B, "2025-03-07T12:00:00.000Z", "APPROVED", 0, "+00:00"); // Pzt 00:00 TR → bu hafta
  add(C, "2025-03-06T12:00:00.000Z");
  add(C, "2025-03-04T12:00:00.000Z", "PENDING"); // yayında değil → sayılmaz
  add(C, "2025-03-02T20:59:00.000Z"); // Pazar 23:59 TR önceki hafta (2025-09)
  add(C, "2025-03-09T21:00:00.000Z"); // Pzt 00:00 TR sonraki hafta (2025-11)

  const cv = await mk(b); const pv = await cv.newPage();
  await go(pv, `/haftalik/${WEEK}`);
  chk("Hafta etiketi: 3 – 9 Mart 2025", (await pv.locator('[data-testid="week-label"]').innerText()).startsWith("3 – 9 Mart 2025"));
  chk("Toplam 6 (bekleyen ve komşu haftalar hariç, TR saat sınırları)", /Bu hafta 6 şikayet/.test(await pv.locator('[data-testid="week-total"]').innerText()));
  const rows = await pv.locator('[data-testid="week-firms"] li').allInnerTexts();
  chk("Sıra: Birinci (3) > İkinci (2) > Üçüncü (1)", rows[0]?.includes(`Hafta Birinci ${ts}`) && rows[1]?.includes(`Hafta İkinci ${ts}`) && rows[2]?.includes(`Hafta Üçüncü ${ts}`) && (await pv.locator('[data-testid="week-firm-count"]').allInnerTexts()).slice(0, 3).join() === "3,2,1", JSON.stringify(rows.map((r) => r.replace(/\n/g, " "))));
  chk("'Bana da oldu' bölümü gerçek sayıyla", /🙋 4/.test(await pv.locator("main").innerText()));
  const html = await (await fetch(`${BASE}/haftalik/${WEEK}`)).text();
  const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1]?.replace(/&amp;/g, "&");
  chk("Dolu hafta: indekslenebilir, OG görseli + açıklamada ilk firmalar", !/noindex/.test(html) && !!og?.includes(`/api/og/haftalik/${WEEK}`) && html.includes(`1. Hafta Birinci ${ts} (3)`));
  chk("Kanonik adres", html.includes(`rel="canonical" href="${BASE.replace("localhost:3211", "")}`) || /rel="canonical" href="[^"]*\/haftalik\/2025-10"/.test(html));
  const img = await fetch(og!.replace(/^https?:\/\/[^/]+/, BASE)); const buf = Buffer.from(await img.arrayBuffer());
  chk("OG görseli PNG 1200x630", img.headers.get("content-type") === "image/png" && buf.readUInt32BE(16) === 1200);
  fs.writeFileSync(`${OUT}/04-og-gorseli-haftalik-yerel.png`, buf);
  await pv.screenshot({ path: `${OUT}/01-haftalik-2025-10-mobil-yerel.png`, fullPage: true });
  chk("Önceki/sonraki hafta bağlantıları", (await pv.locator('[data-testid="week-prev"]').getAttribute("href")) === "/haftalik/2025-09" && (await pv.locator('[data-testid="week-next"]').getAttribute("href")) === "/haftalik/2025-11");
  // komşu haftalar
  await go(pv, "/haftalik/2025-09"); const t9 = await pv.locator("main").innerText();
  chk("2025-09: yalnızca Pazar 23:59 TR şikayeti", t9.includes(`Hafta Üçüncü ${ts}`) && !t9.includes(`Hafta Birinci ${ts}`));
  // boş hafta
  const EMPTY = "2025-14";
  const eCount = Number(q(`SELECT COUNT(*) n FROM "Complaint" WHERE status='APPROVED' AND datetime(approvedAt) >= datetime('2025-03-30T21:00:00Z') AND datetime(approvedAt) < datetime('2025-04-06T21:00:00Z')`)[0].n);
  await go(pv, `/haftalik/${EMPTY}`);
  const eh = await (await fetch(`${BASE}/haftalik/${EMPTY}`)).text();
  chk("Boş hafta: boş durum + noindex (sahte veri yok)", eCount === 0 && (await pv.locator('[data-testid="week-empty"]').count()) === 1 && /noindex/.test(eh) && (await pv.locator('[data-testid="week-firms"]').count()) === 0);
  await pv.screenshot({ path: `${OUT}/02-bos-hafta-mobil-yerel.png`, fullPage: true });
  const eimg = Buffer.from(await (await fetch(`${BASE}/api/og/haftalik/${EMPTY}`)).arrayBuffer());
  fs.writeFileSync(`${OUT}/05-og-gorseli-bos-hafta-yerel.png`, eimg);
  // geçersiz
  for (const bad of ["2025-53", "2025-9", "2099-01", "abc"]) chk(`Geçersiz/gelecek hafta 404: ${bad}`, (await fetch(`${BASE}/haftalik/${bad}`)).status === 404);
  // dizin + site haritası
  await go(pv, "/haftalik");
  const idx = await pv.locator('[data-testid="week-index-item"]').allInnerTexts();
  chk("Dizin: bu hafta en üstte, 2025-10 (6 şikayet) listede, boş hafta yok", /Bu hafta/.test(idx[0] ?? "") && idx.some((t) => t.includes("2025 10. hafta") && /\n6\n/.test(`\n${t}\n`)) && !idx.some((t) => t.includes("2025 14. hafta")));
  await pv.screenshot({ path: `${OUT}/03-haftalik-dizin-mobil-yerel.png`, fullPage: true });
  const sm = await (await fetch(`${BASE}/sitemap.xml`)).text();
  chk("Site haritası: /haftalik + 2025-10 var, boş 2025-14 yok", sm.includes("/haftalik</loc>") && sm.includes("/haftalik/2025-10</loc>") && !sm.includes("/haftalik/2025-14</loc>"));
  await b.close(); done();
})();
