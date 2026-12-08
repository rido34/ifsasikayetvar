// Canlı site: yeni özelliklerin ve firma sahiplenme → admin onayı → firma paneli → firma cevabı akışının uçtan uca testi.
// Test verisi: kullanıcılar canli-ozellik-<ts>-*@example.com, firma "ZZ Canlı Özellik <ts>". Temizlik: tests/live-cleanup.sql (D1'e uygulanır).
// Çalıştırma: LIVE_URL=https://... npx tsx tests/live-features.ts   (admin şifresi ADMIN_CREDENTIALS.txt'den okunur, yazdırılmaz)
import { chromium, type Page } from "playwright";
import fs from "node:fs";

const BASE = process.env.LIVE_URL!;
const creds = fs.readFileSync("ADMIN_CREDENTIALS.txt", "utf8");
const adminPass = creds.match(/Şifre: (.+)/)![1].trim();
const adminEmail = creds.match(/E-posta: (.+)/)![1].trim();
const ts = Date.now().toString().slice(-6);
const O = `canli-ozellik-${ts}-sahip@example.com`, C = `canli-ozellik-${ts}-yorum@example.com`, R = `canli-ozellik-${ts}-yetkili@example.com`;
const company = `ZZ Canlı Özellik ${ts}`;
const title = `Canlı özellik testi ${ts}: ürün teslim edilmedi`;
const results: boolean[] = [];
const ok = (n: string, v: boolean, i = "") => { results.push(v); console.log(`${v ? "✅" : "❌"} ${n}${i ? " — " + i : ""}`); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const mk = async () => { const c = await b.newContext({ locale: "tr-TR" }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); const p = await c.newPage(); p.on("response", (r) => { if (r.status() >= 500) console.log(`   !! HTTP ${r.status()} ${r.url()}`); }); return p; };
  const anon = await mk(), po = await mk(), pc = await mk(), pr = await mk(), admin = await mk();
  const signup = async (p: Page, name: string, email: string) => {
    await p.goto(`${BASE}/kayit`);
    await p.fill('input[name="name"]', name); await p.fill('input[name="email"]', email); await p.fill('input[name="password"]', "TestSifre123"); await p.check('input[name="kvkk"]');
    await p.click('main button[type="submit"]');
    await p.waitForURL((u) => u.pathname === "/hosgeldin", { timeout: 45000 });
    await p.click('[data-testid="welcome-continue"]');
    await p.waitForURL((u) => u.pathname === "/profil", { timeout: 45000 });
  };
  const t = Date.now();
  await admin.goto(`${BASE}/giris`);
  await admin.fill('input[name="email"]', adminEmail); await admin.fill('input[name="password"]', adminPass);
  await admin.click('main button[type="submit"]');
  await admin.waitForURL((u) => u.pathname.startsWith("/admin"), { timeout: 45000 });
  ok("Admin girişi", true, `${Date.now() - t} ms`);

  // E-posta kapalı: eski davranış
  await signup(po, "Canlı Sahip", O);
  ok("Kayıt: e-posta kapalıyken doğrulama istenmedi, /profil'e gitti", true);
  await signup(pc, "Canlı Yorumcu", C);
  await signup(pr, "Canlı Yetkili", R);
  await anon.goto(`${BASE}/sifremi-unuttum`);
  ok("Şifremi unuttum: e-posta kapalı uyarısı", (await anon.getByText("e-posta gönderimi şu anda kapalı").count()) > 0 && (await anon.locator('main button[type="submit"]').isDisabled()));
  await anon.goto(`${BASE}/giris`);
  ok("Giriş sayfasında 'Şifremi unuttum' bağlantısı", (await anon.getByRole("link", { name: "Şifremi unuttum" }).count()) === 1);
  ok("Turnstile kapalı (anahtar yok) → form alanı yok", (await anon.getByTestId("turnstile").count()) === 0);

  // Şikayet → admin onayı
  await po.goto(`${BASE}/sikayet-yaz`);
  await po.fill('[data-testid="company-search"]', company);
  await po.getByText("yeni firma olarak eklenecek").waitFor();
  await po.selectOption('select[name="categoryId"]', { index: 1 });
  await po.fill('input[name="title"]', title);
  await po.fill('textarea[name="body"]', "Bu bir canlı test şikayetidir; sipariş verdim ancak ürün ulaşmadı. Test bittikten sonra silinecektir, lütfen dikkate almayın.");
  await po.check('input[name="terms"]');
  await po.click('main button[type="submit"]');
  await po.waitForURL("**/profil?yeni=*", { timeout: 45000 });
  const cid = new URL(po.url()).searchParams.get("yeni")!;
  await admin.goto(`${BASE}/admin/sikayet/${cid}`);
  await admin.fill('[data-testid="admin-company-email"] input[name="contactEmail"]', `firma-${ts}@example.com`);
  await admin.locator('[data-testid="admin-company-email"]').getByRole("button", { name: "Kaydet" }).click();
  await admin.getByText("E-posta kaydedildi.").waitFor();
  ok("Admin firma iletişim e-postasını kaydetti", true);
  await admin.goto(`${BASE}/admin`);
  await admin.getByTestId("pending-item").filter({ hasText: title }).getByRole("button", { name: /Onayla/ }).click();
  await admin.waitForLoadState("networkidle");
  await anon.goto(`${BASE}/sikayet/${cid}`);
  ok("Şikayet onaylandı ve herkese açık", (await anon.getByText(title).count()) > 0);
  await po.goto(`${BASE}/profil`);
  ok("Şikayetçi sitede 'Şikayetiniz yayında' bildirimini gördü", (await po.getByTestId("notifications").getByText("Şikayetiniz yayında").count()) >= 1);
  await admin.goto(`${BASE}/admin?sekme=firmaeposta`);
  ok("Firma e-postası kaydı: e-posta kapalı → 'Atlandı: e-posta gönderimi kapalı'", (await admin.getByTestId("company-mail-log").filter({ hasText: company }).filter({ hasText: "e-posta gönderimi kapalı" }).count()) === 1);

  // Firma sahiplenme → admin onayı → firma paneli → firma cevabı → çözüldü
  const slug = (await anon.locator('a[href^="/firma/"]').first().getAttribute("href"))!.split("/")[2];
  await pr.goto(`${BASE}/firma/${slug}/sahiplen`);
  await pr.fill('input[name="position"]', "Müşteri Hizmetleri"); await pr.fill('input[name="phone"]', "0212 555 00 00");
  await pr.click('main button[type="submit"]');
  await pr.getByText("Başvurunuz alındı").waitFor();
  await admin.goto(`${BASE}/admin?sekme=sahiplenme`);
  await admin.getByTestId("claim-item").filter({ hasText: company }).getByRole("button", { name: /Onayla/ }).click();
  await admin.waitForLoadState("networkidle");
  await pr.goto(`${BASE}/firma-paneli`);
  ok("Firma sahiplenme onaylandı, Firma Paneli açılıyor", (await pr.getByText(`Firma Paneli: ${company}`).count()) === 1 && (await pr.getByText(title).count()) === 1);
  await pr.fill('[data-testid="company-email-form"] input[name="contactEmail"]', `yetkili-firma-${ts}@example.com`);
  await pr.locator('[data-testid="company-email-form"] button').click();
  await pr.getByText("İletişim e-postası kaydedildi").waitFor();
  ok("Firma yetkilisi iletişim e-postasını güncelledi", true);
  await pr.goto(`${BASE}/sikayet/${cid}`);
  await pr.fill('[data-testid="reply-form"] textarea[name="body"]', "Merhaba, canlı test cevabıdır. Siparişinizi inceliyoruz.");
  await pr.locator('[data-testid="reply-form"] button[type="submit"]').click();
  await pr.getByText("Cevabınız yayınlandı").waitFor();
  await anon.goto(`${BASE}/sikayet/${cid}`);
  ok("Firma cevabı herkese açık sayfada", (await anon.getByText("Firma Yetkilisi ✔").count()) === 1 && (await anon.getByText("canlı test cevabıdır").count()) === 1);
  await po.goto(`${BASE}/profil`);
  ok("Şikayetçi 'firma cevap verdi' bildirimini sitede gördü", (await po.getByTestId("notifications").getByText("Firma şikayetinize cevap verdi").count()) >= 1);
  await po.goto(`${BASE}/sikayet/${cid}`);
  await po.locator('[data-testid="resolve-form"] button[aria-label="5 yıldız"]').click();
  await po.locator('[data-testid="resolve-form"] button[type="submit"]').click();
  await po.getByText("Şikayetçi bu sorunu çözüldü olarak işaretledi").waitFor({ timeout: 45000 });
  ok("Şikayetçi 'çözüldü' işaretledi + puanladı", true);

  // Yorum + oy
  await pc.goto(`${BASE}/sikayet/${cid}`);
  await pc.fill('[data-testid="comment-form"] textarea[name="body"]', "Canlı test yorumu: ben de benzer sorun yaşadım.");
  await pc.locator('[data-testid="comment-form"] button[type="submit"]').click();
  await pc.getByText("Moderatör onayından sonra yayınlanacak").waitFor();
  await pc.reload();
  ok("Yorumcu kendi yorumunu 'onay bekliyor' ile görüyor", (await pc.getByTestId("comment-pending").count()) === 1);
  await anon.reload();
  ok("Ziyaretçi bekleyen yorumu görmüyor", (await anon.getByTestId("comment").count()) === 0);
  await admin.goto(`${BASE}/admin`);
  const pend = admin.getByTestId("pending-comment").filter({ hasText: "Canlı test yorumu" });
  ok("Admin bekleyen listesinde yorum", (await pend.count()) === 1);
  await pend.getByRole("button", { name: /onayla/i }).click();
  await admin.waitForLoadState("networkidle");
  await anon.reload();
  ok("Onaylanan yorum herkese açık", (await anon.getByTestId("comment").count()) === 1);
  await po.goto(`${BASE}/profil`);
  ok("Şikayetçiye yorum bildirimi (sitede)", (await po.getByTestId("notifications").getByText("Şikayetinize yorum yapıldı").count()) >= 1);
  await anon.goto(`${BASE}/sikayetler`);
  ok("Şikayet kartında yorum sayısı", (await anon.getByText(title).count()) > 0 && (await anon.getByTestId("comment-count").first().innerText()).includes("yorum"));
  await pc.goto(`${BASE}/sikayet/${cid}`);
  const vb = pc.getByTestId(`vote-complaint-${cid}`);
  await vb.getByTestId("like").click();
  await vb.locator('[data-testid="like"][aria-pressed="true"]').waitFor();
  await vb.getByTestId("dislike").click();
  await vb.locator('[data-testid="dislike"][aria-pressed="true"]').waitFor();
  ok("Beğen → beğenmeye geçiş (tek oy)", (await vb.getByTestId("likes").innerText()) === "0" && (await vb.getByTestId("dislikes").innerText()) === "1");
  await vb.getByTestId("dislike").click();
  await vb.locator('[data-testid="dislike"][aria-pressed="false"]').waitFor();
  ok("Tekrar tıklayınca oy kalktı", (await vb.getByTestId("dislikes").innerText()) === "0");
  await vb.getByTestId("like").click();
  await vb.locator('[data-testid="like"][aria-pressed="true"]').waitFor();
  await anon.goto(`${BASE}/sikayet/${cid}`);
  ok("Ziyaretçi beğeni sayısını görüyor", (await anon.getByTestId(`vote-complaint-${cid}`).getByTestId("likes").innerText()) === "1");
  const v401 = await anon.request.post(`${BASE}/api/vote`, { data: { type: "COMPLAINT", id: cid, value: 1 } });
  ok("Girişsiz oy API'si 401", v401.status() === 401);

  // İletişim + yardım
  await anon.goto(`${BASE}/iletisim`);
  await anon.fill('input[name="name"]', "Canlı Test"); await anon.fill('input[name="email"]', `canli-ozellik-${ts}-iletisim@example.com`);
  await anon.fill('input[name="subject"]', `Canlı test ${ts}`); await anon.fill('textarea[name="message"]', "Bu bir canlı test mesajıdır, test bittikten sonra silinecektir.");
  await anon.click('main button[type="submit"]');
  await anon.getByTestId("contact-ok").waitFor();
  await admin.goto(`${BASE}/admin?sekme=iletisim`);
  ok("İletişim mesajı admin panelde", (await admin.getByTestId("contact-item").filter({ hasText: `Canlı test ${ts}` }).count()) === 1);
  await anon.goto(`${BASE}/yardim`);
  ok("Yardım/SSS sayfası", (await anon.getByTestId("faq-item").count()) >= 8 && /50 MB/.test(await anon.locator("main").innerText()));
  await anon.goto(`${BASE}/`);
  ok("Ana sayfa (ham D1) açılıyor, test firması listede", (await anon.getByText(company).count()) > 0);

  await b.close();
  console.log(`\n${results.filter(Boolean).length}/${results.length} kontrol başarılı`);
  console.log(`TEST_TS=${ts}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error("HATA:", e.message.split("\n").slice(0, 4).join(" | ")); console.log(`TEST_TS=${ts}`); process.exit(2); });
