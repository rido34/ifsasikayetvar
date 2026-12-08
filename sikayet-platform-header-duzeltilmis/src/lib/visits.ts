// Birinci taraf ziyaret sayacı. Çerez yok; ham IP ve UA saklanmaz, yalnızca günlük tuzlu SHA-256 özetinin ilk 32 hex karakteri.
// Yalnızca sayfa (HTML) isteklerinde, ctx.waitUntil içinde çalışır: sayfa yanıtını geciktirmez, hata verirse sessizce yutulur.
import { istDay } from "./daily-report";

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|facebot|whatsapp|telegram|preview|monitor|uptime|curl|wget|python|httpx|okhttp|axios|node-fetch|go-http|headless|lighthouse|pingdom|statuscake|cloudflare|bingpreview|embedly|vkshare|pinterest|skype|discord|twitter|linkedin|slack|google-|mediapartners|apis-google|feedfetcher|yandex|baidu|duckduck|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot/i;

/** Bu istek sayılmalı mı? (GET + 200 + text/html, bot/yönetim/api/Next iç yolları değil) */
export function shouldCount(req: Request, res: Response, url: URL): boolean {
  if (req.method !== "GET" || res.status !== 200) return false;
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("text/html")) return false;
  const p = url.pathname;
  if (p.startsWith("/admin") || p.startsWith("/api/") || p.startsWith("/_next/") || p === "/robots.txt" || p === "/sitemap.xml") return false;
  const h = req.headers;
  if (h.get("rsc") || h.get("next-router-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch")) return false;
  const ua = h.get("user-agent") || "";
  if (ua.length < 12 || BOT_RE.test(ua)) return false;
  return true;
}

async function hashVisitor(salt: string, day: string, ip: string, ua: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|${day}|${ip}|${ua}`));
  return Array.from(new Uint8Array(buf).subarray(0, 16)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Aynı isolate içinde aynı günün bilinen ziyaretçileri (D1'e gereksiz yazmayı önler).
const seen = new Set<string>();
let seenDay = "";

export async function recordVisit(env: { DB: D1Database; SESSION_SECRET?: string }, req: Request): Promise<void> {
  try {
    const day = istDay(new Date());
    if (day !== seenDay) { seen.clear(); seenDay = day; }
    const ip = req.headers.get("cf-connecting-ip") || "";
    const ua = req.headers.get("user-agent") || "";
    const hash = await hashVisitor(env.SESSION_SECRET || "ifsa-visits", day, ip, ua);
    const stmts: D1PreparedStatement[] = [];
    if (!seen.has(hash)) {
      if (seen.size > 5000) seen.clear();
      seen.add(hash);
      stmts.push(env.DB.prepare('INSERT OR IGNORE INTO "DailyVisitor" ("day","hash") VALUES (?1,?2)').bind(day, hash));
      stmts.push(env.DB.prepare('INSERT INTO "DailyStats" ("date","pageViews","visitors") VALUES (?1,1,changes()) ON CONFLICT("date") DO UPDATE SET "pageViews"="pageViews"+1, "visitors"="visitors"+changes()').bind(day));
    } else {
      stmts.push(env.DB.prepare('INSERT INTO "DailyStats" ("date","pageViews","visitors") VALUES (?1,1,0) ON CONFLICT("date") DO UPDATE SET "pageViews"="pageViews"+1').bind(day));
    }
    await env.DB.batch(stmts);
  } catch (e) {
    // Sayaç hiçbir zaman isteği bozmaz; yalnızca son hatayı tanı için kaydeder (en iyi çaba).
    console.error("[visits]", e);
    try {
      await env.DB.prepare('INSERT INTO "Setting" ("key","value","updatedAt") VALUES (\'visitError\',?1,?2) ON CONFLICT("key") DO UPDATE SET "value"=?1,"updatedAt"=?2').bind(String((e as Error)?.message || e).slice(0, 300), new Date().toISOString()).run();
    } catch {
      /* yut */
    }
  }
}
