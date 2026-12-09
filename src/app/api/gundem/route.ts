import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Item = {
  id: string;
  title: string;
  url: string;
  source: string;
  sourceUrl: string;
  publishedAt: string | null;
  summary: string;
  imageUrl: string | null;
  kind: "resmi-duyuru" | "sektor-haberi" | "kaynakli-vaka";
};
type Source = { name: string; url: string; kind: Item["kind"]; mode: "rss" | "html"; sourceUrl: string };

const SOURCES: Source[] = [
  { name: "Ticaret Bakanlığı · Tüketici Haberleri", url: "https://tuketici.ticaret.gov.tr/haberler", kind: "resmi-duyuru", mode: "html", sourceUrl: "https://tuketici.ticaret.gov.tr/haberler" },
  { name: "Ticaret Bakanlığı · Tüketici Duyuruları", url: "https://tuketici.ticaret.gov.tr/duyurular", kind: "resmi-duyuru", mode: "html", sourceUrl: "https://tuketici.ticaret.gov.tr/duyurular" },
  { name: "BTK · Tüketici Haberleri", url: "https://tuketici.btk.gov.tr/haberler", kind: "resmi-duyuru", mode: "html", sourceUrl: "https://tuketici.btk.gov.tr/haberler" },
  { name: "KVKK · Duyurular", url: "https://www.kvkk.gov.tr/Icerik/2015/Duyurular?page=1", kind: "resmi-duyuru", mode: "html", sourceUrl: "https://www.kvkk.gov.tr/Icerik/2015/Duyurular" },
  { name: "TOBB · Manşet Haberleri", url: "https://www.tobb.org.tr/Sayfalar/RssFeeder.php?List=MansetListesi", kind: "sektor-haberi", mode: "rss", sourceUrl: "https://www.tobb.org.tr/Sayfalar/RSS.php" },
  { name: "TOBB · Duyurular", url: "https://www.tobb.org.tr/Sayfalar/RssFeeder.php?List=DuyurularListesi", kind: "resmi-duyuru", mode: "rss", sourceUrl: "https://www.tobb.org.tr/Sayfalar/RSS.php" },
];

let cache: { at: number; items: Item[]; failures: string[] } | null = null;
const TTL = 10 * 60 * 1000;
const OFFICIAL_HOSTS = ["ticaret.gov.tr", "btk.gov.tr", "kvkk.gov.tr", "tobb.org.tr"];

function decode(s: string) {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (entity, token: string) => {
      const named: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
      const key = token.toLowerCase();
      if (key in named) return named[key];
      const point = key.startsWith("#x") ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      if (!Number.isInteger(point) || point < 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return entity;
      return String.fromCodePoint(point);
    })
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function tag(block: string, name: string) {
  const m = new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i").exec(block);
  return m ? decode(m[1]) : "";
}
function officialUrl(raw: string, base: string) {
  try {
    const u = new URL(raw, base);
    if (u.protocol !== "https:" || !OFFICIAL_HOSTS.some((host) => u.hostname === host || u.hostname.endsWith("." + host))) return null;
    return u.toString();
  } catch { return null; }
}
function imageFromRss(block: string, base: string) {
  const raw = /<(?:media:thumbnail|media:content|enclosure)\b[^>]*\burl=["']([^"']+)["']/i.exec(block)?.[1];
  return raw ? officialUrl(raw, base) : null;
}
function meta(html: string, key: string) {
  const tags = html.match(/<meta\\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const name = /\\b(?:property|name)=["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const content = /\\bcontent=["']([^"']+)["']/i.exec(tag)?.[1];
    if (name === key.toLowerCase() && content) return content.trim();
  }
  return "";
}
async function fetchSource(source: Source): Promise<Item[]> {
  const response = await fetch(source.url, {
    headers: { "User-Agent": "IfsaSikayetVarBot/1.0 (+https://ifsasikayetvar.com)", "Accept": "application/rss+xml, application/xml, text/xml, text/html;q=0.9" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(source.name + ": HTTP " + response.status);
  const body = (await response.text()).slice(0, 1_500_000);
  const out: Item[] = [];
  if (source.mode === "rss") {
    const blocks = body.match(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)>/gi) ?? [];
    for (const block of blocks.slice(0, 25)) {
      const title = tag(block, "title");
      const linkText = tag(block, "link");
      const href = /<link[^>]+href=["']([^"']+)/i.exec(block)?.[1] ?? linkText;
      const url = officialUrl(href, source.url);
      if (!title || !url) continue;
      const dateText = tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || tag(block, "dc:date");
      const parsed = dateText ? new Date(dateText) : null;
      out.push({
        id: url, title: title.slice(0, 240), url, source: source.name, sourceUrl: source.sourceUrl,
        publishedAt: parsed && Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null,
        summary: tag(block, "description").slice(0, 320), imageUrl: imageFromRss(block, source.url), kind: source.kind,
      });
    }
  } else {
    const anchors = [...body.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
    for (const match of anchors) {
      const title = decode(match[2]);
      const url = officialUrl(match[1], source.url);
      if (!title || title.length < 18 || !url) continue;
      if (/ana sayfa|iletişim|mevzuat|çerez|site haritası|giriş yap|üye ol/i.test(title)) continue;
      out.push({
        id: url, title: title.slice(0, 240), url, source: source.name, sourceUrl: source.sourceUrl,
        publishedAt: null, summary: "Resmî kurumun herkese açık duyuru sayfasından alınmıştır.",
        imageUrl: null, kind: source.kind,
      });
    }
  }
  return out;
}
async function enrichFromArticle(item: Item): Promise<Item> {
  if (item.imageUrl) return item;
  try {
    const response = await fetch(item.url, {
      headers: { "User-Agent": "IfsaSikayetVarBot/1.0 (+https://ifsasikayetvar.com)", "Accept": "text/html" },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return item;
    const html = (await response.text()).slice(0, 700_000);
    const rawImage = meta(html, "og:image") || meta(html, "twitter:image");
    const image = rawImage ? officialUrl(rawImage, item.url) : null;
    const description = decode(meta(html, "description") || meta(html, "og:description"));
    const time = meta(html, "article:published_time");
    const parsed = time ? new Date(time) : null;
    return {
      ...item,
      imageUrl: image,
      summary: description ? description.slice(0, 420) : item.summary,
      publishedAt: item.publishedAt || (parsed && Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null),
    };
  } catch { return item; }
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.at < TTL) {
    return NextResponse.json({
      updatedAt: new Date(cache.at).toISOString(), stale: cache.failures.length > 0, items: cache.items,
      sources: SOURCES.map((s) => ({ name: s.name, url: s.sourceUrl })), failures: cache.failures,
    }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  }
  const results = await Promise.allSettled(SOURCES.map(fetchSource));
  const liveItems = results.flatMap((r) => r.status === "fulfilled" ? r.value : []);
  // Kamuya açık haber ve karar metinlerinden derlenen vakalar; gerçek kullanıcı gönderisi/şikâyeti değildir.
  const sourceCases: Item[] = [
    { id: "case-card-fee-2023", title: "Aidatsız kart seçeneği sunulmadığı gerekçesiyle kart aidatı iade edildi", url: "https://www.aa.com.tr/tr/ekonomi/hakem-heyeti-aidatsiz-kredi-karti-secenegi-sunmayan-bankanin-aidati-iadesine-karar-verdi/3041192", source: "Anadolu Ajansı · Tüketici Hakem Heyeti kararı", sourceUrl: "https://www.aa.com.tr/tr/ekonomi/hakem-heyeti-aidatsiz-kredi-karti-secenegi-sunmayan-bankanin-aidati-iadesine-karar-verdi/3041192", publishedAt: "2023-11-02T00:00:00.000Z", summary: "İstanbul'da bir tüketicinin, aidatsız kart seçeneği sunulmadan verilen kredi kartına yansıtılan 473 TL aidat için yaptığı başvuru kabul edildi. Haberde bankanın adı açıklanmadı; özet, haberle aktarılan hakem heyeti kararına dayanır.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-package-tour-2025", title: "İptal edilen paket turun bedelinin hangi kur üzerinden iade edileceği Yargıtay'a taşındı", url: "https://www.aa.com.tr/tr/guncel/yargitaydan-iptal-edilen-paket-tur-ucreti-dava-tarihindeki-doviz-kuruna-gore-iade-edilsin-karari/3592757", source: "Anadolu Ajansı · Yargıtay kararı", sourceUrl: "https://www.aa.com.tr/tr/guncel/yargitaydan-iptal-edilen-paket-tur-ucreti-dava-tarihindeki-doviz-kuruna-gore-iade-edilsin-karari/3592757", publishedAt: "2025-06-10T00:00:00.000Z", summary: "Sağlık sorunları ve pandemi nedeniyle iptal edilen 1.888 avroluk paket turun iadesinde Yargıtay 3. Hukuk Dairesi, dava tarihindeki döviz kurunun esas alınması gerektiğine hükmetti. Tarafların isimleri haberde anonimleştirilmiştir.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-air-ticket-2022", title: "Pandemi nedeniyle kullanılamayan uçak biletinin iadesi konusunda Yargıtay kararı", url: "https://www.aa.com.tr/tr/gundem/yargitay-kovid-19-nedeniyle-bilet-iadesinde-tuketici-hakem-heyetini-isaret-etti/2770898", source: "Anadolu Ajansı · Yargıtay kararı", sourceUrl: "https://www.aa.com.tr/tr/gundem/yargitay-kovid-19-nedeniyle-bilet-iadesinde-tuketici-hakem-heyetini-isaret-etti/2770898", publishedAt: "2022-12-23T00:00:00.000Z", summary: "İstanbul–Barselona uçuşu için alınan biletin pandemi nedeniyle iadesi talebinde tüketici hakem heyetinin verdiği iade kararı, Yargıtay incelemesine konu oldu. Haberde havayolu şirketinin adı açıklanmadı.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-hotel-refund-2025", title: "Otelde temizlik ve kötü koku şikâyeti üzerine konaklama ücretinin yarısının iadesine karar verildi", url: "https://www.aa.com.tr/tr/gundem/tatil-yaptigi-oteldeki-kotu-kokuyu-sikayet-eden-tuketiciye-parasinin-yarisi-iade-edilecek/3629521", source: "Anadolu Ajansı · Tüketici Hakem Heyeti kararı", sourceUrl: "https://www.aa.com.tr/tr/gundem/tatil-yaptigi-oteldeki-kotu-kokuyu-sikayet-eden-tuketiciye-parasinin-yarisi-iade-edilecek/3629521", publishedAt: "2025-07-13T00:00:00.000Z", summary: "Antalya'da konakladığı otelde temizlik ve kanalizasyon kokusu şikâyeti yaşayan tüketicinin başvurusu üzerine, konaklama ücretinin yarısının iadesine karar verildi. Acente ve otelin isimleri haberde belirtilmedi.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-internet-outages-2026", title: "Uzun süreli internet kesintileri nedeniyle alınan cayma bedelinin iadesine karar verildi", url: "https://www.aa.com.tr/tr/ekonomi/internet-kesintileri-ayipli-hizmet-sayildi-cayma-bedelinin-iadesine-karar-verildi/4008930", source: "Anadolu Ajansı · Tüketici Hakem Heyeti kararı", sourceUrl: "https://www.aa.com.tr/tr/ekonomi/internet-kesintileri-ayipli-hizmet-sayildi-cayma-bedelinin-iadesine-karar-verildi/4008930", publishedAt: "2026-07-25T00:00:00.000Z", summary: "İzmir'de uzun süreli bağlantı kesintileri ve hız sorunları nedeniyle aboneliğini sonlandıran tüketiciden alınan 4.211 TL cayma bedelinin iadesine karar verildi. Haberde sağlayıcının adı açıklanmadı.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-auto-part-delay-2026", title: "Yetkili serviste geciken yedek parça nedeniyle oluşan fiyat farkı tüketiciye iade edilecek", url: "https://m.aa.com.tr/tr/gundem/tedarik-sureci-uzayan-yedek-parcaya-yapilan-zam-ayipli-hizmet-sayildi/4129864", source: "Anadolu Ajansı · Tüketici Hakem Heyeti kararı", sourceUrl: "https://m.aa.com.tr/tr/gundem/tedarik-sureci-uzayan-yedek-parcaya-yapilan-zam-ayipli-hizmet-sayildi/4129864", publishedAt: "2026-11-19T00:00:00.000Z", summary: "Kayseri'de yetkili servisten sipariş edilen direksiyon kutusu 90 gün içinde tedarik edilemeyince fiyat artırıldı. Hakem heyeti 66.978,43 TL fiyat farkının tüketiciye iadesine karar verdi. Firma adı açıklanmadı.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-lost-cargo-2025", title: "Kaybolan kargo gönderisiyle ilgili uyuşmazlık Yargıtay incelemesine konu oldu", url: "https://kanunyolu.com.tr/kararlar/yargitay-11-hukuk-dairesi/2025-6819", source: "Yargıtay 11. Hukuk Dairesi · E. 2025/6032, K. 2025/6819", sourceUrl: "https://kanunyolu.com.tr/kararlar/yargitay-11-hukuk-dairesi/2025-6819", publishedAt: "2025-11-18T00:00:00.000Z", summary: "Yalova'daki bir tüketici uyuşmazlığında gönderinin kaybolması üzerine hakem heyeti kararı ve taşıyıcının sorumluluğu tartışıldı. Yargıtay kararında taşıma hukukunun uygulanmasına ilişkin değerlendirme yer aldı; olayın tarafları anonim tutulmuştur.", imageUrl: null, kind: "kaynakli-vaka" },
    { id: "case-defective-phone-2021", title: "Garantiye gönderilen telefon yerine kullanılmış cihaz gönderilmesi uyuşmazlığı", url: "https://h.aa.com.tr/tr/turkiye/mahkemeden-telefonu-arizalanan-tuketiciye-ucret-iadesi-karari/2280421", source: "Anadolu Ajansı · Tüketici mahkemesi kararı", sourceUrl: "https://h.aa.com.tr/tr/turkiye/mahkemeden-telefonu-arizalanan-tuketiciye-ucret-iadesi-karari/2280421", publishedAt: "2021-06-21T00:00:00.000Z", summary: "Aydın'da garanti kapsamındaki telefonu arızalanan tüketiciye yeni olduğu belirtilerek gönderilen cihazın kullanılmış/yenilenmiş olduğu bilirkişi raporuyla belirlendi. Mahkeme, tüketicinin ücret iadesi talebini kabul etti.", imageUrl: null, kind: "kaynakli-vaka" },
  ];
  const failures = results.flatMap((r, i) => r.status === "rejected" ? [SOURCES[i].name] : []);
  const items = [...sourceCases, ...liveItems];
  const unique = [...new Map(items.map((item) => [item.url, item])).values()]
    .sort((a, b) => (b.publishedAt ? Date.parse(b.publishedAt) : 0) - (a.publishedAt ? Date.parse(a.publishedAt) : 0))
    .slice(0, 60);

  // Her kontrolde en güncel 12 içeriğin resmî sayfasındaki kapak görseli ve kısa açıklama alınır.
  // Görsel adresleri yalnızca izin verilen resmî kurum alan adlarından kabul edilir; kaynak içeriği kopyalanmaz.
  const imageCandidates = SOURCES.flatMap((source) => unique.filter((item) => item.source === source.name).slice(0, 2));
  const enriched: Item[] = [];
  for (let i = 0; i < imageCandidates.length; i += 4) {
    enriched.push(...await Promise.all(imageCandidates.slice(i, i + 4).map(enrichFromArticle)));
  }
  const byUrl = new Map(enriched.map((item) => [item.url, item]));
  const finalItems = unique.map((item) => byUrl.get(item.url) ?? item);

  if (finalItems.length || !cache) cache = { at: now, items: finalItems, failures };
  const current = cache;
  return NextResponse.json({
    updatedAt: new Date(current.at).toISOString(), stale: failures.length > 0, items: current.items,
    sources: SOURCES.map((s) => ({ name: s.name, url: s.sourceUrl })), failures,
  }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
