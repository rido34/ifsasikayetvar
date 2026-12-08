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
  kind: "resmi-duyuru" | "sektor-haberi";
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
  const items = results.flatMap((r) => r.status === "fulfilled" ? r.value : []);
  const failures = results.flatMap((r, i) => r.status === "rejected" ? [SOURCES[i].name] : []);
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
