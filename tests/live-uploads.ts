// Ek (fotoğraf + video) uçtan uca testi: yerelde (preview) veya canlıda çalışır; test verisi SİLİNMEZ (id'ler yazdırılır).
// Çalıştırma: LIVE_URL=https://... [CREDS=ADMIN_CREDENTIALS.txt] npx tsx tests/live-uploads.ts   (şifre yazdırılmaz)
/* eslint-disable @typescript-eslint/no-explicit-any */
import { chromium, type APIRequestContext } from "playwright";
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const BASE = process.env.LIVE_URL!;
const creds = fs.readFileSync(process.env.CREDS || "ADMIN_CREDENTIALS.txt", "utf8");
const adminPass = creds.match(/Şifre: (.+)/)![1].trim();
const adminEmail = creds.match(/E-posta: (.+)/)![1].trim();
const ts = Date.now().toString().slice(-6);
const userEmail = `ek-test-${ts}@example.com`;
const company = `ZZ Ek Test Firması ${ts}`;
const title = `Ek testi ${ts}: ürün hasarlı geldi`;
let failed = 0;
const ok = (n: string, v: boolean, i = "") => { if (!v) failed++; console.log(`${v ? "✅" : "❌"} ${n}${i ? " — " + i : ""}`); };

function padded(bytes: number) { // geçerli ftyp başlıklı, "free" kutusuyla doldurulmuş sahte mp4 (yalnızca boyut testi)
  const b = Buffer.alloc(bytes);
  b.writeUInt32BE(24, 0); b.write("ftypisom", 4); b.writeUInt32BE(0, 12); b.write("isommp41", 16);
  b.writeUInt32BE(bytes - 24, 24); b.write("free", 28);
  return b;
}
const post = (r: APIRequestContext, data: Buffer) => r.post(`${BASE}/api/uploads`, { data, headers: { "Content-Type": "application/octet-stream" }, timeout: 180000 });

(async () => {
  const vid = "/tmp/live-test.mp4";
  execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "testsrc=size=160x120:rate=10:duration=2", "-pix_fmt", "yuv420p", "-movflags", "+faststart", vid], { stdio: "pipe" });
  const video = fs.readFileSync(vid);
  const exif = { IFD0: { Make: "GizliMarka" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "29/1 0/1 0/1" } };
  const jpg = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#39c" } }).jpeg().withMetadata({ exif }).toBuffer();
  fs.writeFileSync("/tmp/live-test.jpg", jpg);

  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const mk = async () => { const c = await b.newContext({ locale: "tr-TR" }); await c.addCookies([{ name: "cerez_onay", value: "1", url: BASE }]); return c.newPage(); };
  const anon = await mk(), user = await mk(), admin = await mk();
  for (const p of [anon, user, admin]) p.on("response", (r) => { if (r.status() >= 500) console.log(`   !! HTTP ${r.status()} ${r.url()}`); });

  // Giriş yapmadan yükleme
  let r: any = await post(anon.request, jpg); ok("Girişsiz yükleme reddedildi (401)", r.status() === 401, `HTTP ${r.status()}`);

  // Kayıt
  await user.goto(`${BASE}/kayit`);
  await user.fill('input[name="name"]', "Ek Test"); await user.fill('input[name="email"]', userEmail);
  await user.fill('input[name="password"]', "TestSifre123"); await user.check('input[name="kvkk"]');
  await user.click('button[type="submit"]');
  if (process.env.LOCAL_VERIFY) { // yerel preview'da e-posta doğrulaması açık: kullanıcıyı elle doğrula
    await user.waitForTimeout(1500);
    execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--command", `UPDATE User SET emailVerified=strftime('%s','now')*1000 WHERE email='${userEmail}'`], { stdio: "pipe" });
    await user.goto(`${BASE}/giris`);
    await user.fill('input[name="email"]', userEmail); await user.fill('input[name="password"]', "TestSifre123");
    await user.click('button[type="submit"]');
  }
  await user.waitForURL(/\/(hosgeldin|profil)$/, { timeout: 30000 }).catch(() => {});
  if (user.url().includes("/hosgeldin")) await user.goto(`${BASE}/profil`);
  ok("Kayıt", user.url().includes("/profil"));
  const ur = user.request;

  // Kenar durumlar (API)
  r = await post(ur, Buffer.from("<html><script>alert(1)</script></html>".padEnd(200))); ok("HTML dosyası reddedildi (415)", r.status() === 415, `HTTP ${r.status()}`);
  r = await post(ur, Buffer.concat([Buffer.from([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]), Buffer.alloc(200)])); ok("HEIC (görüntü kapsayıcı) video sayılmadı (415)", r.status() === 415, `HTTP ${r.status()}`);
  r = await post(ur, Buffer.concat([jpg, Buffer.alloc(5 * 1024 * 1024)])); ok("5 MB üstü fotoğraf reddedildi (413)", r.status() === 413, `HTTP ${r.status()}`);
  r = await post(ur, padded(51 * 1024 * 1024)); ok("50 MB üstü video reddedildi (413)", r.status() === 413, `HTTP ${r.status()}`);
  r = await post(ur, Buffer.alloc(0)); ok("Boş dosya reddedildi", r.status() >= 400, `HTTP ${r.status()}`);

  // 50 MB'a yakın video (boyut sınırı + CPU/bellek testi)
  const t = Date.now();
  r = await post(ur, padded(50 * 1024 * 1024));
  const big = r.status() === 200 ? await r.json() : null;
  ok("50 MB video yüklendi (200)", r.status() === 200, `HTTP ${r.status()}, ${Date.now() - t} ms${big ? "" : " " + (await r.text()).slice(0, 200)}`);
  if (big) {
    r = await post(ur, video); ok("İkinci video reddedildi (400)", r.status() === 400, `HTTP ${r.status()}`);
    r = await user.request.delete(`${BASE}/api/uploads/${big.name}`); ok("Sahibi sahipsiz eki silebiliyor", r.status() === 200);
    r = await user.request.get(`${BASE}/api/uploads/${big.name}`); ok("Silinen ek 404", r.status() === 404);
  }
  // 6. fotoğraf
  const photoIds: string[] = [];
  for (let i = 0; i < 5; i++) { r = await post(ur, jpg); if (r.status() === 200) photoIds.push((await r.json()).name); }
  ok("5 fotoğraf yüklendi", photoIds.length === 5);
  r = await post(ur, jpg); ok("6. fotoğraf reddedildi (400)", r.status() === 400, `HTTP ${r.status()}`);
  for (const n of photoIds) await user.request.delete(`${BASE}/api/uploads/${n}`);

  // Gerçek akış: formdan 2 fotoğraf + 1 video
  await user.goto(`${BASE}/sikayet-yaz`);
  ok("Yükleme alanları görünüyor", (await user.locator('input[name="photoPick"]').count()) === 1 && (await user.locator('input[name="videoPick"]').count()) === 1);
  await user.fill('[data-testid="company-search"]', company);
  await user.getByText("yeni firma olarak eklenecek").waitFor();
  await user.selectOption('select[name="categoryId"]', { index: 1 });
  await user.fill('input[name="title"]', title);
  await user.fill('textarea[name="body"]', "Bu bir otomatik canlı test kaydıdır, silinecek. Kargo kutusu ezik ve ürün kırık geldi, fotoğraf ve video ekledim.");
  await user.setInputFiles('input[name="photoPick"]', ["/tmp/live-test.jpg", "/tmp/live-test.jpg"]);
  await user.setInputFiles('input[name="videoPick"]', vid);
  await user.waitForFunction(() => document.querySelectorAll('input[name="attachment"]').length === 3, null, { timeout: 60000 });
  ok("Form: 3 ek yüklendi", true);
  await user.check('input[name="terms"]');
  await user.click('button[type="submit"]');
  await user.waitForURL("**/profil?yeni=*", { timeout: 30000 }).catch(() => {});
  const id = new URL(user.url()).searchParams.get("yeni");
  ok("Şikayet gönderildi (ekli)", !!id, id ?? user.url());
  r = await anon.goto(`${BASE}/sikayet/${id}`); ok("Onaysız şikayet herkese kapalı", r!.status() === 404);

  // Admin
  await admin.goto(`${BASE}/giris`);
  await admin.fill('input[name="email"]', adminEmail); await admin.fill('input[name="password"]', adminPass);
  await admin.click('button[type="submit"]');
  await admin.waitForURL((u) => !u.pathname.startsWith("/giris"), { timeout: 30000 }).catch(() => {});
  await admin.goto(`${BASE}/admin?sekme=bekleyen`);
  const item = admin.getByTestId("pending-item").filter({ hasText: title });
  await item.waitFor({ timeout: 20000 });
  ok("Admin bekleyen listede 2 foto + 1 video görüyor", (await item.locator("img").count()) === 2 && (await item.locator("video").count()) === 1);
  await admin.goto(`${BASE}/admin/sikayet/${id}`);
  const names = await admin.locator("img[src^='/api/uploads/'], video[src^='/api/uploads/']").evaluateAll((els) => els.map((e) => (e.getAttribute("src") || "").replace("/api/uploads/", "").split("#")[0]));
  const [p1, p2] = names.filter((n) => n.endsWith(".jpg")); const vn = names.find((n) => n.endsWith(".mp4"))!;
  ok("Admin ayrıntıda ekleri görüyor", names.length === 3, names.join(","));
  r = await admin.request.get(`${BASE}/api/uploads/${vn}`, { headers: { Range: "bytes=0-9" } }); ok("Admin bekleyen videoyu alabiliyor (206)", r.status() === 206);
  // Admin bir fotoğrafı siler
  await admin.locator('[data-testid="delete-attachment"]').first().click();
  await admin.waitForFunction(() => document.querySelectorAll('[data-testid="delete-attachment"]').length === 2, null, { timeout: 15000 }).catch(() => {});
  const left = await admin.locator('[data-testid="delete-attachment"]').count();
  ok("Admin eki sildi (3 → 2)", left === 2, `kalan ${left}`);
  const gone = [p1, p2].filter(async () => true);
  let deleted = ""; for (const n of [p1, p2]) { const x = await admin.request.get(`${BASE}/api/uploads/${n}`); if (x.status() === 404) deleted = n; }
  ok("Silinen fotoğraf R2'den de gitti (404)", !!deleted && gone.length === 2);
  // Onay
  await admin.goto(`${BASE}/admin?sekme=bekleyen`);
  await admin.getByTestId("pending-item").filter({ hasText: title }).getByRole("button", { name: /Onayla/ }).click();
  await admin.waitForLoadState("networkidle");

  // Herkese açık
  const keep = [p1, p2].find((n) => n !== deleted)!;
  r = await anon.goto(`${BASE}/sikayet/${id}`); const html = await anon.content();
  ok("Onaylı şikayet herkese açık, sayfada video + foto var", r!.status() === 200 && html.includes("<video") && html.includes(`/api/uploads/${keep}`) && html.includes(`/api/uploads/${vn}`));
  r = await anon.request.get(`${BASE}/api/uploads/${keep}`); const pb = await r.body();
  ok("Fotoğraf herkese açık: 200 image/jpeg", r.status() === 200 && r.headers()["content-type"] === "image/jpeg", `${pb.length} bayt`);
  ok("Fotoğrafta EXIF/GPS yok (silindi)", !pb.includes("GizliMarka") && !pb.includes("GPS"));
  r = await anon.request.get(`${BASE}/api/uploads/${vn}`); const vb = await r.body();
  ok("Video herkese açık: 200 video/mp4 + Accept-Ranges", r.status() === 200 && r.headers()["content-type"] === "video/mp4" && r.headers()["accept-ranges"] === "bytes" && vb.equals(video), `${vb.length} bayt, aynı dosya`);
  r = await anon.request.get(`${BASE}/api/uploads/${vn}`, { headers: { Range: "bytes=0-99" } });
  ok("Video Range 0-99: 206 + Content-Range", r.status() === 206 && r.headers()["content-range"] === `bytes 0-99/${video.length}` && (await r.body()).equals(video.subarray(0, 100)), `${r.headers()["content-range"]}`);
  r = await anon.request.get(`${BASE}/api/uploads/${vn}`, { headers: { Range: `bytes=${video.length - 20}-` } });
  ok("Video Range sondan açık uçlu: 206", r.status() === 206 && (await r.body()).equals(video.subarray(video.length - 20)));
  r = await anon.request.get(`${BASE}/api/uploads/${vn}`, { headers: { Range: "bytes=999999999-" } }); ok("Aralık dışı Range: 416", r.status() === 416);
  r = await anon.request.head(`${BASE}/api/uploads/${vn}`); ok("HEAD 200", r.status() === 200, `HTTP ${r.status()}`);
  r = await anon.request.get(`${BASE}/api/uploads/${"a".repeat(32)}.mp4`); ok("Olmayan dosya 404", r.status() === 404);
  const iosOk = await anon.evaluate(async (u) => { const v = document.createElement("video"); v.src = u; v.preload = "metadata"; return await new Promise<string>((res) => { v.onloadedmetadata = () => res(`${v.videoWidth}x${v.videoHeight} ${v.duration.toFixed(1)}s`); v.onerror = () => res("hata"); setTimeout(() => res("zaman aşımı"), 15000); }); }, `${BASE}/api/uploads/${vn}`);
  ok("Tarayıcı videoyu açtı (metadata)", /^\d+x\d+/.test(iosOk), iosOk);
  console.log(`TEST_EMAIL=${userEmail} TEST_COMPANY=${company} COMPLAINT=${id} FILES=${[p1, p2, vn, big?.name].filter(Boolean).join(",")}`);
  console.log(failed ? `\n${failed} kontrol başarısız` : "\nTüm kontroller başarılı");
  await b.close();
  process.exit(failed ? 1 : 0);
})();
