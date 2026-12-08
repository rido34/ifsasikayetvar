import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Item = { id: string; title: string; url: string; source: string; sourceUrl: string; publishedAt: string | null; summary: string; kind: "resmi-duyuru" | "sektor-haberi" };
type Source = { name: string; url: string; kind: Item["kind"]; mode: "rss" | "html"; sourceUrl: string };

const SOURCES: Source[] = [
  { name: "Ticaret Bakanlığı · Tüketici Haberleri", url: "https://tuketici.ticaret.gov.tr/haberler", kind: "resmi-duyuru", mode: "html", sourceUrl: "https://tuketici.ticaret.gov.tr/haberler" },
  { name: "Ticaret Bakanlığı · Tüketici Duyuruları", url: "https://tuketici.ticaret.gov.tr/duyurular", kind: "resmi-duyuru", mode: "html", sourceUrl: "https://tuketici.ticaret.gov.tr/duyurular" },
  { name: "TOBB · Manşet Haberleri", url: "https://www.tobb.org.tr/Sayfalar/RssFeeder.php?List=MansetListesi", kind: "sektor-haberi", mode: "rss", sourceUrl: "https://www.tobb.org.tr/Sayfalar/RSS.php" },
  { name: "TOBB · Duyurular", url: "https://www.tobb.org.tr/Sayfalar/RssFeeder.php?List=DuyurularListesi", kind: "resmi-duyuru", mode: "rss", sourceUrl: "https://www.tobb.org.tr/Sayfalar/RSS.php" },
];

let cache: { at: number; items: Item[]; failures: string[] } | null = null;
const TTL = 10 * 60 * 1000;

function decode(s: string) {
  return s.replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g, "$1")
    // Decode each entity exactly once; decoding &amp; first can turn &amp;lt; into a second entity.
    .replace(/&(#x[\\da-f]+|#\\d+|amp|quot|apos|lt|gt);/gi, (entity, token: string) => {
      const named: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
      const key = token.toLowerCase();
      if (key in named) return named[key];
      const point = key.startsWith("#x") ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      if (!Number.isInteger(point) || point < 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return entity;
      return String.fromCodePoint(point);
    })
    .replace(/<[^>]*>/g, " ").replace(/\\s+/g, " ").trim();
}
function tag(block: string, name: string) {
  const m = new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i").exec(block);
  return m ? decode(m[1]) : "";
}
function safeUrl(raw: string, base: string) {
  try { const u = new URL(raw, base); return u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}
async function fetchSource(source: Source): Promise<Item[]> {
  const response = await fetch(source.url, { headers: { "User-Agent": "IfsaSikayetVarBot/1.0 (+https://ifsasikayetvar.com)", "Accept": "application/rss+xml, application/xml, text/xml, text/html;q=0.9" }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(source.name + ": HTTP " + response.status);
  const body = (await response.text()).slice(0, 1_500_000);
  const out: Item[] = [];
  if (source.mode === "rss") {
    const blocks = body.match(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)>/gi) ?? [];
    for (const block of blocks.slice(0, 25)) {
      const title = tag(block, "title");
      const linkText = tag(block, "link");
      const href = /<link[^>]+href=["']([^"']+)/i.exec(block)?.[1] ?? linkText;
      const url = safeUrl(href, source.url);
      if (!title || !url) continue;
      const date = tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || tag(block, "dc:date");
      const parsed = date ? new Date(date) : null;
      out.push({ id: url, title: title.slice(0, 240), url, source: source.name, sourceUrl: source.sourceUrl, publishedAt: parsed && Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null, summary: tag(block, "description").slice(0, 260), kind: source.kind });
    }
  } else {
    const anchors = [...body.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
    for (const match of anchors) {
      const title = decode(match[2]);
      const url = safeUrl(match[1], source.url);
      if (!title || title.length < 18 || !url || !url.includes("tuketici.ticaret.gov.tr/")) continue;
      if (/ana sayfa|iletişim|mevzuat|kvkk|çerez|site haritası/i.test(title)) continue;
      out.push({ id: url, title: title.slice(0, 240), url, source: source.name, sourceUrl: source.sourceUrl, publishedAt: null, summary: "Ticaret Bakanlığı Tüketicinin Korunması ve Piyasa Gözetimi Genel Müdürlüğü sayfasından alınmıştır.", kind: source.kind });
    }
  }
  return out;
}

export async function GET() {
  const now = Date.now();
  if (cache && now - cache.at < TTL) return NextResponse.json({ updatedAt: new Date(cache.at).toISOString(), stale: cache.failures.length > 0, items: cache.items, sources: SOURCES.map(s => ({ name: s.name, url: s.sourceUrl })), failures: cache.failures }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  const results = await Promise.allSettled(SOURCES.map(fetchSource));
  const items = results.flatMap(r => r.status === "fulfilled" ? r.value : []);
  const failures = results.flatMap((r, i) => r.status === "rejected" ? [SOURCES[i].name] : []);
  const unique = [...new Map(items.map(i => [i.url, i])).values()]
    .sort((a, b) => (b.publishedAt ? Date.parse(b.publishedAt) : 0) - (a.publishedAt ? Date.parse(a.publishedAt) : 0))
    .slice(0, 60);
  if (unique.length || !cache) cache = { at: now, items: unique, failures };
  const current = cache;
  return NextResponse.json({ updatedAt: new Date(current.at).toISOString(), stale: failures.length > 0, items: current.items, sources: SOURCES.map(s => ({ name: s.name, url: s.sourceUrl })), failures }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
