// D1 için tohum (seed) SQL üreticisi. Veritabanına doğrudan yazmaz: seed-out/*.sql dosyası üretir,
// siz `wrangler d1 execute` ile uygularsınız (yerel ve canlı için aynı yöntem).
//
//   npm run seed:prod   → SADECE yönetici hesabı + kategoriler (canlı için). Şifre rastgele üretilir,
//                         ADMIN_CREDENTIALS.txt (demo: ADMIN_CREDENTIALS.local.txt) dosyasına yazılır. Yeniden çalıştırmak yönetici şifresini sıfırlar.
//   npm run seed:demo   → yukarıdakine ek olarak SAHTE demo firma/kullanıcı/şikayetler (yalnızca yerel geliştirme!)
import fs from "node:fs";
import { hashPassword } from "../src/lib/password";
import { normalizeTr } from "../src/lib/search";
import { CATEGORIES, catId as categoryId } from "../src/lib/categories";

const MODE = process.argv[2] === "demo" ? "demo" : "prod";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "ifsadolandiricisayfalar@gmail.com";
const APP_URL = process.env.APP_URL || "http://localhost:3210";

const companies = [
  ["Örnek Kargo A.Ş.", "ornek-kargo", "kargo"], ["DemoMarket (Örnek)", "demomarket", "e-ticaret"], ["Hayali Bank (Örnek)", "hayali-bank", "banka"],
  ["TestTel İletişim (Örnek)", "testtel", "telekom"], ["Uydurma Turizm (Örnek)", "uydurma-turizm", "turizm"], ["ÖrnekTekno Elektronik", "ornektekno", "elektronik"],
  ["Demo Burger (Örnek)", "demo-burger", "yeme-icme"], ["Sahte Seyahat Otobüs (Örnek)", "sahte-seyahat", "ulasim"],
];
const samples: [string, string, string][] = [
  ["ornek-kargo", "Kargom 10 gündür aynı şubede bekliyor", "Siparişimi verdiğim mağaza kargoyu 10 gün önce teslim etti ancak paket hâlâ aktarma merkezinde görünüyor. Müşteri hizmetlerini üç kez aradım, her seferinde 'yarın çıkacak' dendi. Takip numarası güncellenmiyor."],
  ["ornek-kargo", "Kurye eve gelmeden 'adreste bulunamadı' yazdı", "Gün boyu evdeydim, zil çalmadı, kimse aramadı. Akşam sistemde 'alıcı adreste bulunamadı' yazıyor. Paketi şubeden almam istendi ama şube 15 km uzakta. Bu durumun düzeltilmesini istiyorum."],
  ["demomarket", "İade ettiğim ürünün parası 3 haftadır yatmadı", "Hatalı gelen ayakkabıyı iade ettim, iade kargoya verildi ve mağazaya ulaştı. Aradan üç hafta geçti ama ücret kartıma yansımadı. Destek ekibi sadece otomatik mesaj gönderiyor."],
  ["demomarket", "Sepette indirimli görünen fiyat ödemede değişti", "Kampanyalı fiyatla sepete eklediğim ürün ödeme adımında daha yüksek fiyatla geldi. Ekran görüntüsü aldım. Kampanya koşullarına uyulmasını talep ediyorum."],
  ["hayali-bank", "Kartımdan bilgim dışında yıllık ücret kesildi", "Ücretsiz olarak sunulan kartımdan habersiz yıllık kart ücreti tahsil edildi. Şubeye gittiğimde çağrı merkezine yönlendirildim, çağrı merkezi ise şubeye. Ücretin iadesini istiyorum."],
  ["testtel", "Taahhüt bitmesine rağmen fatura yükseldi", "24 aylık taahhüdüm bitti ve hiçbir bilgilendirme yapılmadan faturam iki katına çıktı. Tarife değişikliği için başvurduğumda cayma bedeli istendi. Bu uygulama hakkında açıklama bekliyorum."],
  ["testtel", "Evde internet 5 gündür çalışmıyor", "Altyapı arızası denildi ve 48 saat içinde çözüleceği söylendi. Beş gün geçti, evden çalışıyorum ve ciddi mağduriyet yaşıyorum. Kesinti süresince faturadan düşüş yapılmasını talep ediyorum."],
  ["uydurma-turizm", "Otel rezervasyonum habersiz iptal edildi", "Ödemesini yaptığım otel rezervasyonu tatile iki gün kala iptal edildi. Bana daha düşük standartta bir otel önerildi. Ücret farkının iadesini ve yazılı açıklama istiyorum."],
  ["ornektekno", "Garantili telefon 45 gündür serviste", "Telefonum ekran arızası nedeniyle garanti kapsamında servise gönderildi. Yasal süre olan 20 iş günü geçmesine rağmen cihaz teslim edilmedi ve ikame cihaz verilmedi."],
  ["demo-burger", "Sipariş eksik geldi, iade yapılmadı", "Menü siparişimde içecek ve patates gelmedi. Uygulama üzerinden fotoğrafla bildirdim fakat 'inceleniyor' durumunda kaldı. Eksik ürün bedelinin iadesini istiyorum."],
  ["sahte-seyahat", "Otobüs 3 saat rötar yaptı, bilgi verilmedi", "Gece seferi için terminalde bekledik, otobüs 3 saat geç geldi ve hiçbir duyuru yapılmadı. Aktarmalı yolculuğumu kaçırdım. Bilet ücretinin iadesini talep ediyorum."],
  ["ornektekno", "Kargoda hasar gören ürünü değiştirmiyorlar", "Bilgisayarım kutusu ezik ve ekranı çatlak geldi. Teslimatta tutanak tutturdum ama mağaza kargo firmasını, kargo firması mağazayı suçluyor. Ürünün değiştirilmesini istiyorum."],
];

const q = (v: unknown): string =>
  v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : typeof v === "boolean" ? (v ? "1" : "0") : `'${String(v).replace(/'/g, "''")}'`;
const insert = (table: string, row: Record<string, unknown>) =>
  `INSERT OR IGNORE INTO "${table}" (${Object.keys(row).map((k) => `"${k}"`).join(", ")}) VALUES (${Object.values(row).map(q).join(", ")});`;
const iso = (d: Date) => d.toISOString();
const alnum = (s: string) => s.replace(/[^a-z0-9]/gi, "");

async function main() {
  const sql: string[] = [];
  const catId = (slug: string) => categoryId(slug);
  for (const c of CATEGORIES) sql.push(insert("Category", { id: catId(c.slug), name: c.name, slug: c.slug, icon: c.icon, sortOrder: c.sortOrder, groupName: c.groupName }));

  // Yönetici: yoksa oluşturur, varsa şifresini ve rolünü günceller
  const adminPassword = process.env.ADMIN_PASSWORD || btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12)))).replace(/[+/=]/g, "x");
  const hash = await hashPassword(adminPassword);
  const now = iso(new Date());
  sql.push(
    `INSERT INTO "User" ("id","email","passwordHash","name","role","emailVerified","createdAt") VALUES ('admin001', ${q(ADMIN_EMAIL)}, ${q(hash)}, 'Yönetici', 'ADMIN', ${q(now)}, ${q(now)}) ` +
      `ON CONFLICT("email") DO UPDATE SET "passwordHash"=excluded."passwordHash", "role"='ADMIN', "emailVerified"=excluded."emailVerified";`,
  );
  let creds = `İfşa Şikayetvar yönetici hesabı (GİZLİ - paylaşmayın, ilk girişten sonra şifreyi değiştirin)\n\nGiriş: ${APP_URL}/giris\nE-posta: ${ADMIN_EMAIL}\nŞifre: ${adminPassword}\n`;

  if (MODE === "demo") {
    const demoHash = await hashPassword("Demo12345");
    const users = [["demouser01", "ayse.demo@example.com", "Ayşe Demir"], ["demouser02", "mehmet.demo@example.com", "Mehmet Kaya"], ["demouser03", "zeynep.demo@example.com", "Zeynep Yıldız"]];
    for (const [id, email, name] of users) sql.push(insert("User", { id, email, name, passwordHash: demoHash, emailVerified: now, createdAt: now }));
    const compId = (slug: string) => "democo" + alnum(slug);
    const compCat: Record<string, string> = {};
    for (const [name, slug, c] of companies) {
      sql.push(insert("Company", { id: compId(slug), name, nameNorm: normalizeTr(name), slug, description: "Bu firma demo amaçlı uydurulmuş örnek bir kayıttır.", claimed: slug === "ornek-kargo", createdAt: now }));
      compCat[slug] = catId(c);
    }
    sql.push(insert("User", { id: "demorep01", email: "yetkili.demo@example.com", name: "Kargo Yetkilisi", passwordHash: demoHash, emailVerified: now, companyId: compId("ornek-kargo"), createdAt: now }));
    const t0 = Date.now();
    samples.forEach(([slug, title, body], i) => {
      const created = new Date(t0 - (i + 1) * 3600_000 * (5 + i * 7));
      const id = "democomplaint" + String(i + 1).padStart(2, "0");
      const resolved = slug === "ornek-kargo" && i === 0;
      sql.push(insert("Complaint", {
        id, title, body, searchText: normalizeTr(`${title} ${body}`), status: "APPROVED", approvedAt: iso(new Date(created.getTime() + 3600_000)),
        createdAt: iso(created), updatedAt: iso(created), views: 40 + ((i * 37) % 300), ip: `192.0.2.${10 + i}`, userAgent: "seed",
        userId: users[i % users.length][0], companyId: compId(slug), categoryId: compCat[slug], resolved, resolvedAt: resolved ? now : null, rating: resolved ? 4 : null,
      }));
      if (slug === "ornek-kargo")
        sql.push(insert("Reply", { id: "demoreply" + String(i + 1).padStart(2, "0"), complaintId: id, body: "Merhaba, yaşadığınız aksaklık için özür dileriz. Gönderiniz bugün dağıtıma çıkarılmıştır. Ekibimiz sizinle iletişime geçecek.", isCompany: true, companyId: compId(slug), userId: "demorep01", ip: "192.0.2.200", createdAt: iso(new Date(created.getTime() + 7200_000)) }));
    });
    const pt = "Faturama tanımadığım ek paket eklendi";
    const pb = "Son faturamda talep etmediğim 'dijital paket' ücreti var. Müşteri hizmetleri paketi iptal etti ama ücreti iade etmedi. İadenin yapılmasını istiyorum, lütfen yardımcı olun.";
    sql.push(insert("Complaint", { id: "democomplaintpending", title: pt, body: pb, searchText: normalizeTr(`${pt} ${pb}`), ip: "192.0.2.99", userId: "demouser02", companyId: compId("testtel"), categoryId: catId("telekom"), createdAt: now, updatedAt: now }));
    creds += `\nDemo kullanıcılar (hepsi sahte, şifre: Demo12345):\n  ayse.demo@example.com, mehmet.demo@example.com, zeynep.demo@example.com\nDemo firma yetkilisi (Örnek Kargo A.Ş.): yetkili.demo@example.com / Demo12345\n`;
  }

  fs.mkdirSync("seed-out", { recursive: true });
  const file = `seed-out/seed-${MODE}.sql`;
  fs.writeFileSync(file, sql.join("\n") + "\n");
  const credFile = MODE === "demo" ? "ADMIN_CREDENTIALS.local.txt" : "ADMIN_CREDENTIALS.txt";
  fs.writeFileSync(credFile, creds, { mode: 0o600 });
  console.log(`${file} üretildi (${sql.length} komut). Yönetici bilgileri ${credFile} dosyasına yazıldı.`);
  console.log(MODE === "demo" ? "Uygula: npm run seed:demo:apply" : "Uygula (yerel): npm run seed:prod:local | (canlı): npm run seed:prod:remote");
}

main();
