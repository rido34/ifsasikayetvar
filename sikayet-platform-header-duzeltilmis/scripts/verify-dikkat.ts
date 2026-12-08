import { ADMIN, BASE, browser, chk, done, go, login, mk, mkComplaint, outDir, post, q, signup, w } from "./e2e-lib";
const OUT = outDir("dikkat");
(async () => {
  w('DELETE FROM "RateLimit"');
  const b = await browser();
  const ts = Date.now().toString().slice(-6);
  const PHONE = `0532 7${ts.slice(0, 2)} ${ts.slice(2, 4)} ${ts.slice(4, 6)}`, PHONE_N = `+905327${ts}`;
  const IBAN = "TR330006100519786457841326";
  const c1 = await mk(b); const p1 = await c1.newPage();
  const U1 = await signup(p1, `Dikkat Test ${ts}`, `dk1-${ts}@example.com`);
  const c2 = await mk(b); const p2 = await c2.newPage();
  const U2 = await signup(p2, `Dikkat Iki ${ts}`, `dk2-${ts}@example.com`);
  const C1 = `dk-c1-${ts}`, C2 = `dk-c2-${ts}`, CP = `dk-cp-${ts}`;
  mkComplaint(C1, `IBAN'a para gönderdim ürün gelmedi ${ts}`, U1);
  mkComplaint(C2, `Aynı numara beni de dolandırdı ${ts}`, U2);
  mkComplaint(CP, `Bekleyen şikayet ${ts}`, U1, { status: "PENDING" });
  // önceki çalıştırmalardan kalan IBAN kaydını temizle (yerel)
  w('DELETE FROM "ScamEntry" WHERE "value" = ?', IBAN);

  // 1) Boş liste / arama yok
  const cv = await mk(b); const pv = await cv.newPage();
  await go(pv, `/dikkat?q=${encodeURIComponent(PHONE)}`);
  chk("Arama: listede yoksa 'yok ama güvenli demek değil' mesajı", (await pv.locator('[data-testid="scam-noresult"]').count()) === 1);

  // 2) Üye bildirimi (şikayet detayından)
  await go(p1, `/sikayet/${C1}`);
  await p1.click('[data-testid="scam-from-complaint"]'); await p1.waitForURL(/\/dikkat\/bildir/); await p1.waitForLoadState("networkidle");
  chk("Şikayet detayından bildir: şikayet bağlantısı önceden dolu", (await p1.inputValue('textarea[name="complaints"]')).includes(`/sikayet/${C1}`));
  await p1.check('input[name="kind"][value="IBAN"]'); await p1.fill('input[name="value"]', "TR33 0006 1005 1978 6457 8413 27");
  await post(p1, () => p1.click('[data-testid="scam-report-form"] button[type="submit"]'));
  chk("Hatalı IBAN (kontrol hanesi) reddedilir", /Geçerli bir IBAN/.test(await p1.locator("main").innerText()));
  await p1.fill('input[name="value"]', "tr33 0006 1005 1978 6457 8413 26");
  await p1.fill('textarea[name="complaints"]', `${BASE}/sikayet/${CP}`);
  await post(p1, () => p1.click('[data-testid="scam-report-form"] button[type="submit"]'));
  chk("Yayında olmayan şikayete bağlı bildirim reddedilir", /yayında değil/.test(await p1.locator("main").innerText()));
  await p1.fill('textarea[name="complaints"]', `${BASE}/sikayet/${C1}`); await p1.fill('textarea[name="note"]', "Bu IBAN'a 2.500 TL gönderdim.");
  await p1.locator('[data-testid="scam-report-form"]').screenshot({ path: `${OUT}/02-uye-bildirim-formu-yerel.png` }).catch(() => {});
  await p1.screenshot({ path: `${OUT}/02-uye-bildirim-formu-yerel.png`, fullPage: true });
  await post(p1, () => p1.click('[data-testid="scam-report-form"] button[type="submit"]'));
  chk("Bildirim alındı", (await p1.locator('[data-testid="scam-report-ok"]').count()) === 1);
  const E = q('SELECT id, status FROM "ScamEntry" WHERE "kind"=\'IBAN\' AND "value"=?', IBAN)[0];
  chk("Kayıt PENDING, herkese kapalı", E?.status === "PENDING");
  await go(pv, `/dikkat?q=${IBAN}`);
  chk("Onaysız kayıt aramada da görünmez", (await pv.locator('[data-testid="scam-hit"]').count()) === 0);
  chk("Onaysız kayıt sayfası 404", (await pv.goto(`${BASE}/dikkat/${E.id}`))?.status() === 404);
  // ikinci üye aynı IBAN + telefon
  await go(p2, "/dikkat/bildir");
  await p2.check('input[name="kind"][value="IBAN"]'); await p2.fill('input[name="value"]', IBAN); await p2.fill('textarea[name="complaints"]', C2);
  await post(p2, () => p2.click('[data-testid="scam-report-form"] button[type="submit"]'));
  await go(p2, "/dikkat/bildir");
  await p2.check('input[name="kind"][value="PHONE"]'); await p2.fill('input[name="value"]', PHONE); await p2.fill('textarea[name="complaints"]', C2);
  await post(p2, () => p2.click('[data-testid="scam-report-form"] button[type="submit"]'));
  await go(p1, "/dikkat/bildir");
  await p1.check('input[name="kind"][value="IBAN"]'); await p1.fill('input[name="value"]', IBAN); await p1.fill('textarea[name="complaints"]', C1);
  await post(p1, () => p1.click('[data-testid="scam-report-form"] button[type="submit"]'));
  chk("Aynı üye aynı kaydı ikinci kez bildiremez", /daha önce bildirdiniz/.test(await p1.locator("main").innerText()));

  // 3) Yönetici onayı
  const ca = await mk(b); const pa = await ca.newPage();
  await login(pa, ADMIN[0], ADMIN[1]);
  await go(pa, "/admin?sekme=dikkat");
  const card = pa.locator('[data-testid="scam-pending"]', { hasText: "TR33 0006" });
  chk("Admin: bekleyen kayıt tam değer + 2 bildirim + şikayet bağlantıları", (await card.count()) === 1 && (await card.locator("li").count()) === 2);
  await card.scrollIntoViewIfNeeded(); await pa.screenshot({ path: `${OUT}/04-admin-dikkat-sekmesi-yerel.png`, fullPage: false });
  await post(pa, () => card.locator('[data-testid="scam-approve"]').click());
  const E2 = q('SELECT status, reportCount FROM "ScamEntry" WHERE id = ?', E.id)[0];
  chk("Onay: 'Onaylı uyarı', 2 bildirim", E2.status === "APPROVED" && Number(E2.reportCount) === 2);
  chk("Bildirim sahiplerine site içi bildirim", q("SELECT 1 FROM Notification WHERE type='SCAM_APPROVED' AND userId IN (?,?)", U1, U2).length === 2);
  const phoneCard = pa.locator('[data-testid="scam-pending"]', { hasText: "+90 532" });
  await post(pa, () => phoneCard.locator('[data-testid="scam-review"]').click());
  const EP = q('SELECT id, status FROM "ScamEntry" WHERE value = ?', PHONE_N)[0];
  chk("Telefon 'İnceleniyor' olarak yayınlandı", EP?.status === "REVIEW");

  // 4) Herkese açık liste + arama
  await go(pv, "/dikkat");
  const items = await pv.locator('[data-testid="scam-item-value"]').allInnerTexts();
  chk("Liste: IBAN maskeli (ilk 4 + son 4)", items.includes("TR33 **** **** **** **** 1326"));
  chk("Liste: telefon maskeli", items.some((t) => t.startsWith("+90 532 *** **")) && !items.some((t) => t.includes(ts.slice(0, 4))));
  chk("Liste: durum etiketleri (Onaylı uyarı / İnceleniyor) ve bildirim sayısı", /Onaylı uyarı/.test(await pv.locator('[data-testid="scam-list"]').innerText()) && /İnceleniyor/.test(await pv.locator('[data-testid="scam-list"]').innerText()) && /2 bildirim/.test(await pv.locator('[data-testid="scam-list"]').innerText()));
  chk("Liste: 'kullanıcı bildirimlerine göre' + yasal açıklama", /kullanıcı bildirimlerine göre/.test(await pv.locator('[data-testid="scam-list"]').innerText()) && /hukuki bir yargısı değildir/.test(await pv.locator('[data-testid="scam-disclaimer"]').innerText()));
  await pv.screenshot({ path: `${OUT}/01-dikkat-listesi-yerel.png`, fullPage: true });
  await go(pv, `/dikkat?q=${encodeURIComponent("tr33 0006 1005 1978 6457 8413 26")}`);
  chk("Arama: birebir eşleşmede TAM değer gösterilir", (await pv.locator('[data-testid="scam-hit-value"]').innerText()) === "TR33 0006 1005 1978 6457 8413 26");
  await pv.screenshot({ path: `${OUT}/03-arama-sonucu-yerel.png`, fullPage: false });
  await go(pv, `/dikkat?q=${encodeURIComponent("+90 (532) 7" + ts)}`);
  chk("Arama: telefon farklı yazımla bulunur", (await pv.locator('[data-testid="scam-hit"]').count()) === 1);
  await go(pv, `/dikkat?q=TR3300061005`);
  chk("Arama: kısmi IBAN eşleşmez (tam değer sızmaz)", (await pv.locator('[data-testid="scam-hit"]').count()) === 0);

  // 5) Kayıt sayfası + itiraz
  await go(pv, `/dikkat/${E.id}`);
  chk("Kayıt sayfası: maskeli değer + ilgili 2 şikayet", /TR33 \*\*\*\*/.test(await pv.locator("h1").innerText()) && (await pv.locator('a[href^="/sikayet/"]').count()) === 2);
  await pv.click("#itiraz summary");
  await pv.fill('input[name="name"]', "Hesap Sahibi"); await pv.fill('input[name="email"]', `itiraz-${ts}@example.com`);
  await pv.fill('textarea[name="message"]', "Bu IBAN bana ait, sorun karşılıklı anlaşmayla çözüldü; kaydın kaldırılmasını talep ediyorum.");
  await pv.screenshot({ path: `${OUT}/05-kayit-sayfasi-itiraz-formu-yerel.png`, fullPage: true });
  await post(pv, () => pv.click('[data-testid="objection-form"] button[type="submit"]'));
  chk("İtiraz alındı; 'Onaylı uyarı' → 'İnceleniyor'", (await pv.locator('[data-testid="objection-ok"]').count()) === 1 && q('SELECT status FROM "ScamEntry" WHERE id = ?', E.id)[0].status === "REVIEW");
  await go(pa, "/admin?sekme=dikkat");
  const ob = pa.locator('[data-testid="scam-objection"]', { hasText: "Hesap Sahibi" });
  chk("Admin: itiraz görünür", (await ob.count()) === 1);
  await post(pa, () => ob.locator('[data-testid="objection-hide"]').click());
  chk("İtiraz kararı: kayıt gizlendi", q('SELECT status FROM "ScamEntry" WHERE id = ?', E.id)[0].status === "HIDDEN");
  await go(pv, `/dikkat?q=${IBAN}`);
  chk("Gizli kayıt aramada çıkmaz, sayfası 404", (await pv.locator('[data-testid="scam-hit"]').count()) === 0 && (await pv.goto(`${BASE}/dikkat/${E.id}`))?.status() === 404);
  // yeni bildirim gizli kaydı otomatik yayınlamaz
  const c3 = await mk(b); const p3 = await c3.newPage(); await signup(p3, `Dikkat Uc ${ts}`, `dk3-${ts}@example.com`);
  await go(p3, "/dikkat/bildir"); await p3.check('input[name="kind"][value="IBAN"]'); await p3.fill('input[name="value"]', IBAN); await p3.fill('textarea[name="complaints"]', C1);
  await post(p3, () => p3.click('[data-testid="scam-report-form"] button[type="submit"]'));
  await go(pa, "/admin?sekme=dikkat");
  await post(pa, () => pa.locator('[data-testid="scam-pending"]', { hasText: "TR33 0006" }).locator('[data-testid="scam-approve"]').click());
  chk("Gizli kayda gelen yeni bildirim onaylansa da kayıt gizli kalır", q('SELECT status, reportCount FROM "ScamEntry" WHERE id = ?', E.id)[0].status === "HIDDEN");
  await post(pa, () => pa.locator('[data-testid="scam-published"]', { hasText: "TR33 0006" }).locator('[data-testid="scam-unhide"]').click());
  chk("Admin 'Göster' ile yeniden yayınlar (İnceleniyor)", q('SELECT status FROM "ScamEntry" WHERE id = ?', E.id)[0].status === "REVIEW");
  // 6) yetki
  const cx = await mk(b); const px = await cx.newPage();
  await go(px, "/dikkat/bildir"); chk("Bildirim formu girişsiz → giriş", /\/giris/.test(px.url()));
  await go(p1, "/admin?sekme=dikkat"); chk("Normal üye admin sekmesini göremez", /\/giris/.test(p1.url()) || !(await p1.locator('[data-testid="scam-admin"]').count()));
  await b.close(); done();
})();
