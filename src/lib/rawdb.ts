import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { ScoreInput } from "./scorecard";
import { unsealData } from "iron-session";
import { env } from "./env";

// /api/uploads (GET/POST/DELETE) aynı sayfada birkaç dosya için EŞ ZAMANLI çağrılır (5 fotoğraf + video). Prisma istemcisi isolate
// içinde paylaşıldığı için eşzamanlı isteklerde Workers "promise resolved from a different request context" uyarısı verip isteği
// askıda bırakabiliyor (canlıda gözlendi, HTTP 500) ve Prisma başlatma CPU'su ücretsiz plan (10 ms) için ağır. Bu yüzden dosya
// uç noktaları Prisma KULLANMAZ: doğrudan D1 (hazır SQL) + iron-session çözümü.

type Row = Record<string, unknown>;

function d1() {
  return (getCloudflareContext().env as unknown as { DB: D1Database }).DB;
}

export type AttachmentInfo = { name: string; contentType: string; size: number; userId: string; status: string | null };

export async function attachmentInfo(name: string): Promise<AttachmentInfo | null> {
  const r = await d1()
    .prepare('SELECT a."name" AS name, a."contentType" AS contentType, a."size" AS size, a."userId" AS userId, c."status" AS status FROM "Attachment" a LEFT JOIN "Complaint" c ON c."id" = a."complaintId" WHERE a."name" = ?1')
    .bind(name)
    .first<Row>();
  return r ? { name: String(r.name), contentType: String(r.contentType), size: Number(r.size), userId: String(r.userId), status: (r.status as string | null) ?? null } : null;
}

export type RawUser = { id: string; role: string; emailVerified: boolean; verifiedUntil: string | null };

/** İstek çerezindeki oturumdan kullanıcıyı bulur; yoksa null. */
export async function sessionUserRaw(req: Request): Promise<RawUser | null> {
  const cookie = req.headers.get("cookie") || "";
  const m = /(?:^|;\s*)sh_session=([^;]+)/.exec(cookie);
  const password = env("SESSION_SECRET");
  if (!m || !password) return null;
  try {
    const data = await unsealData<{ userId?: string }>(decodeURIComponent(m[1]), { password });
    if (!data.userId) return null;
    const u = await d1().prepare('SELECT "id" AS id, "role" AS role, "emailVerified" AS ev, "verifiedUntil" AS vu FROM "User" WHERE "id" = ?1').bind(data.userId).first<Row>();
    return u ? { id: String(u.id), role: String(u.role), emailVerified: u.ev != null, verifiedUntil: u.vu ? String(u.vu) : null } : null;
  } catch {
    return null;
  }
}

/** Atomik hız sınırı (tek SQL): sınır aşıldıysa Türkçe hata metni, değilse null. Tablo/pencere mantığı ratelimit.ts ile aynı. */
export async function rateLimitRaw(label: string, key: string, limit: number, windowSec: number): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000);
  const r = await d1()
    .prepare(
      'INSERT INTO "RateLimit" ("key", "count", "windowStart") VALUES (?1, 1, ?2) ON CONFLICT("key") DO UPDATE SET ' +
        '"count" = CASE WHEN ?2 - "windowStart" >= ?3 THEN 1 ELSE "count" + 1 END, ' +
        '"windowStart" = CASE WHEN ?2 - "windowStart" >= ?3 THEN ?2 ELSE "windowStart" END RETURNING "count", "windowStart"',
    )
    .bind(key, now, windowSec)
    .first<Row>();
  if (r && Number(r.count) > limit) return `${label}. Lütfen yaklaşık ${Math.ceil((Number(r.windowStart) + windowSec - now) / 60)} dakika sonra tekrar deneyin.`;
  return null;
}

/** Üyeliksiz dosyalarını IP'ye bağlı sabit, tahmin edilmesi zor bir sahip kimliğiyle sınırlar. */
export async function guestUploadOwnerId(ip: string): Promise<string> {
  const bytes = new TextEncoder().encode("guest-upload:" + ip);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return "guest_" + Array.from(new Uint8Array(digest).slice(0, 16), (x) => x.toString(16).padStart(2, "0")).join("");
}

export async function pendingAttachmentCounts(userId: string): Promise<{ PHOTO: number; VIDEO: number }> {
  const rs = await d1().prepare('SELECT "kind" AS kind, COUNT(*) AS n FROM "Attachment" WHERE "userId" = ?1 AND "complaintId" IS NULL GROUP BY "kind"').bind(userId).all<Row>();
  const out = { PHOTO: 0, VIDEO: 0 };
  for (const r of rs.results) if (r.kind === "PHOTO" || r.kind === "VIDEO") out[r.kind] = Number(r.n);
  return out;
}

export async function staleOrphans(userId: string, olderThanMs: number): Promise<string[]> {
  const rs = await d1().prepare('SELECT "name" AS name FROM "Attachment" WHERE "userId" = ?1 AND "complaintId" IS NULL AND "createdAt" < ?2 LIMIT 20').bind(userId, new Date(Date.now() - olderThanMs).toISOString()).all<Row>();
  return rs.results.map((r) => String(r.name));
}

export async function insertAttachment(a: { name: string; kind: "PHOTO" | "VIDEO"; contentType: string; size: number; userId: string }): Promise<string> {
  const id = "att" + crypto.randomUUID().replace(/-/g, "");
  await d1()
    .prepare('INSERT INTO "Attachment" ("id", "name", "kind", "contentType", "size", "userId", "createdAt") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(id, a.name, a.kind, a.contentType, a.size, a.userId, new Date().toISOString())
    .run();
  return id;
}

export async function deleteAttachmentRow(name: string) {
  await d1().prepare('DELETE FROM "Attachment" WHERE "name" = ?1').bind(name).run();
}

// ---------- Oylar (beğen / beğenme) ----------
export type VoteTarget = "COMPLAINT" | "COMMENT";
export type VoteSummary = { likes: number; dislikes: number; mine: 0 | 1 | -1 };

/** Yayında (onaylı) bir şikayet/yorum mu? Yoksa oy verilemez. */
export async function votableTarget(type: VoteTarget, id: string): Promise<boolean> {
  const sql =
    type === "COMPLAINT"
      ? 'SELECT 1 AS ok FROM "Complaint" WHERE "id" = ?1 AND "status" = \'APPROVED\' AND "isSample" = 0'
      : 'SELECT 1 AS ok FROM "Comment" m JOIN "Complaint" c ON c."id" = m."complaintId" WHERE m."id" = ?1 AND m."status" = \'APPROVED\' AND c."status" = \'APPROVED\' AND c."isSample" = 0';
  return !!(await d1().prepare(sql).bind(id).first<Row>());
}

export async function voteSummary(type: VoteTarget, id: string, userId?: string | null): Promise<VoteSummary> {
  const r = await d1()
    .prepare('SELECT COALESCE(SUM(CASE WHEN "value" = 1 THEN 1 ELSE 0 END), 0) AS likes, COALESCE(SUM(CASE WHEN "value" = -1 THEN 1 ELSE 0 END), 0) AS dislikes, MAX(CASE WHEN "userId" = ?3 THEN "value" END) AS mine FROM "Vote" WHERE "targetType" = ?1 AND "targetId" = ?2')
    .bind(type, id, userId ?? "")
    .first<Row>();
  const mine = Number(r?.mine ?? 0);
  return { likes: Number(r?.likes ?? 0), dislikes: Number(r?.dislikes ?? 0), mine: mine === 1 ? 1 : mine === -1 ? -1 : 0 };
}

/** Sayfa için toplu özet: id → özet. (D1 en çok 100 bağlama izin verir; 90'lık parçalar halinde sorgulanır.) */
export async function voteSummaries(type: VoteTarget, ids: string[], userId?: string | null): Promise<Record<string, VoteSummary>> {
  const out: Record<string, VoteSummary> = {};
  for (const id of ids) out[id] = { likes: 0, dislikes: 0, mine: 0 };
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const marks = part.map((_, k) => `?${k + 2}`).join(",");
    const rs = await d1()
      .prepare(`SELECT "targetId" AS id, "value" AS value, "userId" AS userId FROM "Vote" WHERE "targetType" = ?1 AND "targetId" IN (${marks})`)
      .bind(type, ...part)
      .all<Row>();
    for (const r of rs.results) {
      const o = out[String(r.id)];
      if (!o) continue;
      if (Number(r.value) === 1) o.likes++; else o.dislikes++;
      if (userId && String(r.userId) === userId) o.mine = Number(r.value) === 1 ? 1 : -1;
    }
  }
  return out;
}

/** Oy ver / geri çek / değiştir. Aynı değer tekrar gelirse oy kaldırılır. Benzersiz kısıt: (userId, targetType, targetId). */
export async function castVote(userId: string, type: VoteTarget, id: string, value: 1 | -1): Promise<VoteSummary> {
  const cur = await d1().prepare('SELECT "value" AS value FROM "Vote" WHERE "userId" = ?1 AND "targetType" = ?2 AND "targetId" = ?3').bind(userId, type, id).first<Row>();
  if (cur && Number(cur.value) === value) {
    await d1().prepare('DELETE FROM "Vote" WHERE "userId" = ?1 AND "targetType" = ?2 AND "targetId" = ?3').bind(userId, type, id).run();
  } else {
    await d1()
      .prepare('INSERT INTO "Vote" ("id", "userId", "targetType", "targetId", "value", "createdAt") VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT("userId", "targetType", "targetId") DO UPDATE SET "value" = excluded."value"')
      .bind("vt" + crypto.randomUUID().replace(/-/g, ""), userId, type, id, value, new Date().toISOString())
      .run();
  }
  return voteSummary(type, id, userId);
}

// ---------- Ana sayfa (sık açılan sayfa): Prisma'sız, doğrudan D1 ----------
// Prisma istemcisi isolate içinde paylaşıldığından eşzamanlı isteklerde askıda kalma riski vardı; ana sayfanın okumaları
// hazır SQL ile yapılır (5 sorgu, tek D1 bağlaması). Çıktı biçimi ComplaintCard / sayfa ile uyumludur.
function toDate(v: unknown): Date {
  if (typeof v === "number") return new Date(v);
  const s = String(v ?? "");
  if (/^\d+$/.test(s)) return new Date(Number(s));
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(" ", "T") + "Z");
}

const CARD_SQL =
  'SELECT c."id" AS id, c."title" AS title, c."body" AS body, c."createdAt" AS createdAt, c."views" AS views, c."resolved" AS resolved, c."meTooCount" AS meTooCount, c."featuredUntil" AS featuredUntil, c."promotionUntil" AS promotionUntil, c."isSample" AS isSample, c."guestName" AS guestName, ' +
  'co."name" AS companyName, co."slug" AS companySlug, ca."name" AS categoryName, u."name" AS userName, u."id" AS userId, u."avatarKey" AS avatarKey, u."avatarStyle" AS avatarStyle, u."verifiedUntil" AS verifiedUntil, c."anonymous" AS anonymous, ' +
  '(SELECT COUNT(*) FROM "Comment" m WHERE m."complaintId" = c."id" AND m."status" = \'APPROVED\') AS commentCount, ' +
  'EXISTS(SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1) AS answered ' +
  'FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" JOIN "Category" ca ON ca."id" = c."categoryId" JOIN "User" u ON u."id" = c."userId" ' +
  'WHERE c."status" = \'APPROVED\' ';

function card(r: Row) {
  return {
    id: String(r.id), title: String(r.title), body: String(r.body), createdAt: toDate(r.createdAt), views: Number(r.views), resolved: !!Number(r.resolved), meTooCount: Number(r.meTooCount ?? 0), featuredUntil: r.featuredUntil ? toDate(r.featuredUntil) : null, promotionUntil: r.promotionUntil ? toDate(r.promotionUntil) : null, isSample: !!Number(r.isSample),
    company: { name: String(r.companyName), slug: String(r.companySlug) }, category: { name: String(r.categoryName) }, user: { id: String(r.userId), name: !!Number(r.isSample) && r.guestName ? String(r.guestName) : String(r.userName), avatarKey: !!Number(r.isSample) && r.guestName ? "demo-" + ((Number(String(r.id).replace(/[^0-9]/g, "")) % 8) + 1) + ".svg" : (r.avatarKey as string | null) ?? null, avatarStyle: (r.avatarStyle as string | null) ?? null, verifiedUntil: (r.verifiedUntil as string | null) ?? null }, anonymous: !!Number(r.anonymous),
    _count: { comments: Number(r.commentCount) }, replies: Number(r.answered) ? [{ id: "x" }] : [],
  };
}

export async function homeData() {
  const db = d1();
  const nowIso = new Date().toISOString();
  const [featured, popular, samples, cats, cos, totals] = await Promise.all([
    db.prepare(CARD_SQL + 'AND c."isSample" = 0 AND (datetime(c."featuredUntil") > datetime(?1) OR datetime(c."promotionUntil") > datetime(?1)) ORDER BY CASE WHEN datetime(c."promotionUntil") > datetime(?1) THEN datetime(c."promotionUntil") ELSE c."featuredUntil" END DESC LIMIT 3').bind(nowIso).all<Row>(),
    db.prepare(CARD_SQL + 'AND c."isSample" = 0 ORDER BY c."views" DESC, c."approvedAt" DESC LIMIT 8').all<Row>(),
    db.prepare(CARD_SQL + 'AND c."isSample" = 1 ORDER BY c."approvedAt" DESC, c."id" ASC LIMIT 8').all<Row>(),
    db.prepare('SELECT ca."id" AS id, ca."name" AS name, ca."slug" AS slug, ca."icon" AS icon, ca."sortOrder" AS sortOrder, ca."groupName" AS groupName, (SELECT COUNT(*) FROM "Complaint" c WHERE c."categoryId" = ca."id" AND c."status" = \'APPROVED\' AND c."isSample" = 0) AS n FROM "Category" ca ORDER BY ca."sortOrder" ASC, ca."name" ASC').all<Row>(),
    db.prepare(`SELECT co."id" AS id, co."name" AS name, co."slug" AS slug, co."claimed" AS claimed, (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = co."id" AND c."status" = 'APPROVED' AND c."isSample" = 0) AS n FROM "Company" co WHERE co."slug" != 'misafir-firma-onay-bekliyor' AND co."slug" NOT LIKE 'ornek-demo-%' ORDER BY (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = co."id" AND c."isSample" = 0) DESC, co."name" ASC LIMIT 8`).all<Row>(),
    db.prepare(`SELECT (SELECT COUNT(*) FROM "Complaint" WHERE "status" = 'APPROVED' AND "isSample" = 0) AS total, (SELECT COUNT(*) FROM "Complaint" WHERE "status" = 'APPROVED' AND "isSample" = 0 AND "resolved" = 1) AS resolved, (SELECT COUNT(*) FROM "Company" WHERE "slug" != 'misafir-firma-onay-bekliyor' AND "slug" NOT LIKE 'ornek-demo-%') AS companies`).first<Row>(),
  ]);
  return {
    featured: featured.results.map(card),
    popular: popular.results.map(card),
    samples: samples.results.map(card),
    categories: cats.results.map((r) => ({ id: String(r.id), name: String(r.name), slug: String(r.slug), icon: String(r.icon), sortOrder: Number(r.sortOrder ?? 100), groupName: String(r.groupName ?? "Diğer"), count: Number(r.n) })),
    companies: cos.results.map((r) => ({ id: String(r.id), name: String(r.name), slug: String(r.slug), claimed: !!Number(r.claimed), count: Number(r.n) })),
    totals: [Number(totals?.total ?? 0), Number(totals?.resolved ?? 0), Number(totals?.companies ?? 0)] as [number, number, number],
  };
}

// ---------- Ana sayfa "Nabız" (canlı bölümler) ----------
// Tek D1 toplu çağrısı (batch) + isolate içinde 15 sn bellek önbelleği: sayfa ve /api/nabiz aynı veriyi paylaşır, böylece kalabalıkta bile
// saniyede en fazla ~1/15 D1 turu yapılır (ücretsiz plan CPU'su düşük kalır). Yalnızca onaylı (APPROVED) şikayetler sayılır; sahte veri yok.
export type NabizItem = { id: string; title: string; company: string; companySlug: string; category: string; icon: string; at: string; answered: boolean; resolved: boolean; rating: number | null; days: number | null; meTooCount: number; isSample: boolean };
export type NabizCompany = { name: string; slug: string; claimed: boolean; n: number; answered: number; resolved: number; total: number; meToo?: number };
export type NabizData = {
  now: string;
  totals: { total: number; resolved: number; responders: number; resolvedToday: number; newToday: number };
  newest: NabizItem[];
  resolved: NabizItem[];
  trending: NabizCompany[];
  responders: NabizCompany[];
};

const NABIZ_ITEM_SQL =
  'SELECT c."id" AS id, c."title" AS title, c."approvedAt" AS approvedAt, c."resolvedAt" AS resolvedAt, c."resolved" AS resolved, c."rating" AS rating, c."meTooCount" AS meTooCount, c."isSample" AS isSample, co."name" AS companyName, co."slug" AS companySlug, ca."name" AS categoryName, ca."icon" AS icon, ' +
  'EXISTS(SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1) AS answered ' +
  'FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" JOIN "Category" ca ON ca."id" = c."categoryId" ';

let nabizCache: { at: number; data: NabizData } | null = null;
const NABIZ_TTL_MS = 10_000;

function nabizItem(r: Row): NabizItem {
  const approved = r.approvedAt ? toDate(r.approvedAt) : null;
  const resolvedAt = r.resolvedAt ? toDate(r.resolvedAt) : null;
  const resolved = !!Number(r.resolved);
  const at = resolved ? (resolvedAt ?? approved ?? new Date()) : (approved ?? new Date());
  const days = resolved && approved && resolvedAt ? Math.max(0, Math.floor((resolvedAt.getTime() - approved.getTime()) / 86400000)) : null;
  return {
    id: String(r.id), title: String(r.title), company: String(r.companyName), companySlug: String(r.companySlug), category: String(r.categoryName), icon: String(r.icon),
    at: at.toISOString(), answered: !!Number(r.answered), resolved, rating: r.rating == null ? null : Number(r.rating), days, meTooCount: Number(r.meTooCount ?? 0), isSample: !!Number(r.isSample),
  };
}

/** n: akışlarda en çok kaç satır (ana sayfa ve canlı izle 20). Bütün gerçek onaylı kayıtlar /sikayetler sayfasında sayfalı olarak listelenir. */
export async function nabizData(n = 8): Promise<NabizData> {
  const lim = Math.max(1, Math.min(20, Math.floor(n)));
  const cut = (d: NabizData): NabizData => ({ ...d, now: new Date().toISOString(), newest: d.newest.slice(0, lim), resolved: d.resolved.slice(0, lim) });
  if (nabizCache && Date.now() - nabizCache.at < NABIZ_TTL_MS) return cut(nabizCache.data);
  const nowMs = Date.now();
  const dayMs = 86400000;
  const istanbulOffset = 3 * 3600_000; // Türkiye UTC+3 (yaz/kış saati uygulaması yok)
  const dayStart = new Date(Math.floor((nowMs + istanbulOffset) / dayMs) * dayMs - istanbulOffset).toISOString();
  const weekAgo = new Date(nowMs - 7 * dayMs).toISOString();
  const db = d1();
  const [tot, newest, resolved, trending, responders] = await db.batch<Row>([
    db.prepare(
      'SELECT COUNT(*) AS total, COALESCE(SUM("resolved"), 0) AS resolved, ' +
        '(SELECT COUNT(DISTINCT r."companyId") FROM "Reply" r JOIN "Complaint" c2 ON c2."id" = r."complaintId" WHERE r."isCompany" = 1 AND c2."status" = \'APPROVED\') AS responders, ' +
        'COALESCE(SUM(CASE WHEN "resolved" = 1 AND "resolvedAt" >= ?1 THEN 1 ELSE 0 END), 0) AS resolvedToday, ' +
        'COALESCE(SUM(CASE WHEN "approvedAt" >= ?1 THEN 1 ELSE 0 END), 0) AS newToday ' +
        'FROM "Complaint" WHERE "status" = \'APPROVED\' AND "isSample" = 0',
    ).bind(dayStart),
    db.prepare(NABIZ_ITEM_SQL + 'WHERE c."status" = \'APPROVED\' AND c."isSample" = 0 ORDER BY c."approvedAt" DESC LIMIT 20'),
    db.prepare(NABIZ_ITEM_SQL + 'WHERE c."status" = \'APPROVED\' AND c."isSample" = 0 AND c."resolved" = 1 ORDER BY c."resolvedAt" DESC LIMIT 20'),
    db.prepare(
      'SELECT co."name" AS name, co."slug" AS slug, co."claimed" AS claimed, COUNT(*) AS n, COALESCE(SUM(c."meTooCount"), 0) AS meToo FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" ' +
        'WHERE c."status" = \'APPROVED\' AND c."isSample" = 0 AND c."approvedAt" >= ?1 GROUP BY co."id" ORDER BY meToo DESC, n DESC, co."name" ASC LIMIT 5',
    ).bind(weekAgo),
    db.prepare(
      'SELECT co."name" AS name, co."slug" AS slug, co."claimed" AS claimed, COUNT(*) AS total, ' +
        'SUM(EXISTS(SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1)) AS answered, COALESCE(SUM(c."resolved"), 0) AS resolved ' +
        'FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" WHERE c."status" = \'APPROVED\' AND c."isSample" = 0 GROUP BY co."id" HAVING answered > 0 ' +
        'ORDER BY (answered * 1.0 / total) DESC, answered DESC, co."name" ASC LIMIT 5',
    ),
  ]);
  const t = tot.results[0] ?? {};
  const data: NabizData = {
    now: new Date().toISOString(),
    totals: { total: Number(t.total ?? 0), resolved: Number(t.resolved ?? 0), responders: Number(t.responders ?? 0), resolvedToday: Number(t.resolvedToday ?? 0), newToday: Number(t.newToday ?? 0) },
    newest: newest.results.map((r) => nabizItem(r)),
    resolved: resolved.results.map((r) => nabizItem(r)),
    trending: trending.results.map((r) => ({ name: String(r.name), slug: String(r.slug), claimed: !!Number(r.claimed), n: Number(r.n), answered: 0, resolved: 0, total: Number(r.n), meToo: Number(r.meToo ?? 0) })),
    responders: responders.results.map((r) => ({ name: String(r.name), slug: String(r.slug), claimed: !!Number(r.claimed), n: Number(r.answered), answered: Number(r.answered ?? 0), resolved: Number(r.resolved ?? 0), total: Number(r.total) })),
  };
  nabizCache = { at: Date.now(), data };
  return cut(data);
}

/** sitemap.xml için: yayındaki şikayetler, firmalar ve kategoriler (son değişiklik tarihleriyle; ham D1, hafif). */
export async function sitemapData(): Promise<{ complaints: { id: string; at: string | null }[]; companies: { slug: string; at: string | null }[]; categories: { slug: string; at: string | null }[]; legal: string[] }> {
  const db = d1();
  const [c, f, k] = await db.batch<Row>([
    db.prepare("SELECT id, COALESCE(approvedAt, createdAt) AS at FROM Complaint WHERE status='APPROVED' AND isSample=0 ORDER BY createdAt DESC LIMIT 40000"),
    db.prepare("SELECT co.slug AS slug, COALESCE((SELECT MAX(COALESCE(c.approvedAt, c.createdAt)) FROM Complaint c WHERE c.companyId = co.id AND c.status='APPROVED' AND c.isSample=0), co.createdAt) AS at FROM Company co WHERE co.slug NOT LIKE 'ornek-demo-%' ORDER BY co.name LIMIT 5000"),
    db.prepare("SELECT ca.slug AS slug, MAX(COALESCE(c.approvedAt, c.createdAt)) AS at FROM Category ca JOIN Complaint c ON c.categoryId = ca.id AND c.status='APPROVED' AND c.isSample=0 GROUP BY ca.id ORDER BY ca.sortOrder LIMIT 500"),
  ]);
  return {
    complaints: (c.results || []).map((r) => ({ id: String(r.id), at: r.at ? String(r.at) : null })),
    companies: (f.results || []).map((r) => ({ slug: String(r.slug), at: r.at ? String(r.at) : null })),
    categories: (k.results || []).map((r) => ({ slug: String(r.slug), at: r.at ? String(r.at) : null })),
    legal: [],
  };
}

// ---------- Arama önerileri (otomatik tamamlama) ----------
const likeEsc = (s: string) => s.replace(/[\\%_]/g, (m) => "\\" + m);

/** `qn`: normalizeTr'den geçmiş sorgu. Firmalar (ad başı eşleşenler önce) + yayındaki şikayetler. */
export async function searchSuggest(qn: string): Promise<{ companies: { name: string; slug: string; n: number }[]; complaints: { id: string; title: string; company: string }[] }> {
  const pat = `%${likeEsc(qn)}%`;
  const starts = `${likeEsc(qn)}%`;
  const db = d1();
  const [co, cm] = await db.batch<Row>([
    db.prepare(
      'SELECT co."name" AS name, co."slug" AS slug, (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = co."id" AND c."status" = \'APPROVED\') AS n FROM "Company" co ' +
        'WHERE co."nameNorm" LIKE ?1 ESCAPE \'\\\' ORDER BY ' + TOP_PLACEMENT_SQL + ' DESC, (co."nameNorm" LIKE ?2 ESCAPE \'\\\') DESC, n DESC, co."name" ASC LIMIT 5',
    ).bind(pat, starts),
    db.prepare(
      'SELECT c."id" AS id, c."title" AS title, co."name" AS company FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" ' +
        'WHERE c."status" = \'APPROVED\' AND c."searchText" LIKE ?1 ESCAPE \'\\\' ORDER BY c."views" DESC, c."approvedAt" DESC LIMIT 5',
    ).bind(pat),
  ]);
  return {
    companies: co.results.map((r) => ({ name: String(r.name), slug: String(r.slug), n: Number(r.n) })),
    complaints: cm.results.map((r) => ({ id: String(r.id), title: String(r.title), company: String(r.company) })),
  };
}

// ---------- Firma listesi / sıralamalar (özet istatistiklerle, tek SQL) ----------
export type CompanyAgg = { id: string; name: string; slug: string; claimed: boolean; logoKey: string | null; total: number; answered: number; resolved: number; avgRating: number | null; rated: number; meToo: number; top: boolean };

/** Profesyonel ve Kurumsal (aktif) firmalar liste/arama sonuçlarında üstte (1/0). "Öne çıkan" etiketiyle gösterilir; karne/puanı etkilemez. */
export const TOP_PLACEMENT_SQL = `(CASE WHEN co."premiumUntil" IS NOT NULL AND datetime(co."premiumUntil") > datetime('now') AND COALESCE(co."planTier", 'PROFESYONEL') IN ('PROFESYONEL', 'KURUMSAL') THEN 1 ELSE 0 END)`;
const AGG_SQL =
  'SELECT co."id" AS id, co."name" AS name, co."slug" AS slug, co."claimed" AS claimed, co."logoKey" AS logoKey, COUNT(c."id") AS total, ' +
  'COALESCE(SUM(EXISTS(SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1)), 0) AS answered, ' +
  'COALESCE(SUM(c."resolved"), 0) AS resolved, AVG(c."rating") AS avgRating, COUNT(c."rating") AS rated, COALESCE(SUM(c."meTooCount"), 0) AS meToo, ' + TOP_PLACEMENT_SQL + ' AS top ' +
  'FROM "Company" co LEFT JOIN "Complaint" c ON c."companyId" = co."id" AND c."status" = \'APPROVED\' AND c."isSample" = 0 ';

function agg(r: Row): CompanyAgg {
  return {
    id: String(r.id), name: String(r.name), slug: String(r.slug), claimed: !!Number(r.claimed), logoKey: (r.logoKey as string | null) ?? null,
    total: Number(r.total), answered: Number(r.answered), resolved: Number(r.resolved), avgRating: r.avgRating == null ? null : Number(r.avgRating), rated: Number(r.rated), meToo: Number(r.meToo ?? 0), top: !!Number(r.top ?? 0),
  };
}

export async function companiesList(qn: string, page: number, per: number): Promise<{ items: CompanyAgg[]; total: number; all: number }> {
  const db = d1();
  const pat = `%${likeEsc(qn)}%`;
  const where = qn ? 'WHERE co."nameNorm" LIKE ?1 ESCAPE \'\\\' AND co."slug" != \'misafir-firma-onay-bekliyor\' AND co."slug" NOT LIKE \'ornek-demo-%\' ' : 'WHERE co."slug" != \'misafir-firma-onay-bekliyor\' AND co."slug" NOT LIKE \'ornek-demo-%\' ';
  const bind = <T extends D1PreparedStatement>(st: T, ...extra: unknown[]) => (qn ? st.bind(pat, ...extra) : extra.length ? st.bind(...extra) : st);
  const lim = qn ? '?2 OFFSET ?3' : '?1 OFFSET ?2';
  const [items, cnt, all] = await db.batch<Row>([
    bind(db.prepare(AGG_SQL + where + `GROUP BY co."id" ORDER BY ${TOP_PLACEMENT_SQL} DESC, co."name" ASC LIMIT ${lim}`), per, (page - 1) * per),
    bind(db.prepare('SELECT COUNT(*) AS n FROM "Company" co ' + where)),
    db.prepare('SELECT COUNT(*) AS n FROM "Company" WHERE "slug" != \'misafir-firma-onay-bekliyor\' AND "slug" NOT LIKE \'ornek-demo-%\''),
  ]);
  return { items: items.results.map(agg), total: Number(cnt.results[0]?.n ?? 0), all: Number(all.results[0]?.n ?? 0) };
}

export const RANK_MIN_COMPLAINTS = 3;
export const RANK_MIN_RATINGS = 2;

// ---------- Firma karnesi ----------
const SCORE_SQL =
  'SELECT c."companyId" AS companyId, COUNT(c."id") AS total, SUM(CASE WHEN r."fr" IS NOT NULL THEN 1 ELSE 0 END) AS answered, SUM(CASE WHEN c."resolved" THEN 1 ELSE 0 END) AS resolved, ' +
  'AVG(CASE WHEN r."fr" IS NOT NULL THEN MAX(0, (julianday(r."fr") - julianday(COALESCE(c."approvedAt", c."createdAt"))) * 24) END) AS avgH, ' +
  'SUM(CASE WHEN c."rating" IS NOT NULL THEN 1 ELSE 0 END) AS rated, AVG(c."rating") AS avgRating ' +
  'FROM "Complaint" c LEFT JOIN (SELECT "complaintId", MIN(datetime("createdAt")) AS fr FROM "Reply" WHERE "isCompany" = 1 GROUP BY "complaintId") r ON r."complaintId" = c."id" ' +
  'WHERE c."status" = \'APPROVED\' AND c."isSample" = 0 ';
function scoreRow(r: Row): ScoreInput {
  return { total: Number(r.total ?? 0), answered: Number(r.answered ?? 0), resolved: Number(r.resolved ?? 0), avgFirstResponseHours: r.avgH == null ? null : Number(r.avgH), rated: Number(r.rated ?? 0), avgRating: r.avgRating == null ? null : Number(r.avgRating) };
}
/** Tek firmanın karne girdileri */
export async function companyScoreInput(companyId: string): Promise<ScoreInput> {
  const r = await d1().prepare(SCORE_SQL + 'AND c."companyId" = ?1').bind(companyId).first<Row>();
  return r ? scoreRow(r) : { total: 0, answered: 0, resolved: 0, avgFirstResponseHours: null, rated: 0, avgRating: null };
}
/** En az `min` yayındaki şikayeti olan tüm firmaların karne girdileri */
export async function scoreInputs(min: number): Promise<Map<string, ScoreInput>> {
  const rs = await d1().prepare(SCORE_SQL + 'GROUP BY c."companyId" HAVING total >= ?1').bind(min).all<Row>();
  return new Map(rs.results.map((r) => [String(r.companyId), scoreRow(r)]));
}

// ---------- Haftalık en çok şikayet edilenler ----------
// Tarih sütunu ISO metin (Z ya da +00:00) veya epoch ms olabilir; karşılaştırma her zaman datetime() ile.
const TS = (col: string) => `(CASE WHEN typeof(${col}) = 'integer' THEN datetime(${col} / 1000, 'unixepoch') ELSE datetime(${col}) END)`;
export type WeeklyFirm = { id: string; name: string; slug: string; claimed: boolean; logoKey: string | null; n: number; answered: number; resolved: number };
export type WeeklyData = { total: number; firms: WeeklyFirm[]; categories: { name: string; slug: string; n: number }[]; complaints: { id: string; title: string; meTooCount: number; company: string }[] };
export async function weeklyData(start: Date, end: Date, limit = 10): Promise<WeeklyData> {
  const db = d1();
  const W = `c."status" = 'APPROVED' AND c."isSample" = 0 AND c."approvedAt" IS NOT NULL AND ${TS('c."approvedAt"')} >= datetime(?1) AND ${TS('c."approvedAt"')} < datetime(?2)`;
  const a = start.toISOString(), b = end.toISOString();
  const [t, f, k, m] = await db.batch<Row>([
    db.prepare(`SELECT COUNT(*) AS n FROM "Complaint" c WHERE ${W}`).bind(a, b),
    db.prepare(`SELECT co."id" AS id, co."name" AS name, co."slug" AS slug, co."claimed" AS claimed, co."logoKey" AS logoKey, COUNT(c."id") AS n, SUM(CASE WHEN EXISTS (SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1) THEN 1 ELSE 0 END) AS answered, SUM(CASE WHEN c."resolved" THEN 1 ELSE 0 END) AS resolved FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" WHERE ${W} GROUP BY co."id" ORDER BY n DESC, co."name" ASC LIMIT ?3`).bind(a, b, limit),
    db.prepare(`SELECT ca."name" AS name, ca."slug" AS slug, COUNT(c."id") AS n FROM "Complaint" c JOIN "Category" ca ON ca."id" = c."categoryId" WHERE ${W} GROUP BY ca."id" ORDER BY n DESC, ca."name" ASC LIMIT 5`).bind(a, b),
    db.prepare(`SELECT c."id" AS id, c."title" AS title, c."meTooCount" AS meTooCount, co."name" AS company FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" WHERE ${W} AND c."meTooCount" > 0 ORDER BY c."meTooCount" DESC, ${TS('c."approvedAt"')} DESC LIMIT 5`).bind(a, b),
  ]);
  return {
    total: Number(t.results[0]?.n ?? 0),
    firms: f.results.map((r) => ({ id: String(r.id), name: String(r.name), slug: String(r.slug), claimed: !!r.claimed, logoKey: r.logoKey ? String(r.logoKey) : null, n: Number(r.n), answered: Number(r.answered ?? 0), resolved: Number(r.resolved ?? 0) })),
    categories: k.results.map((r) => ({ name: String(r.name), slug: String(r.slug), n: Number(r.n) })),
    complaints: m.results.map((r) => ({ id: String(r.id), title: String(r.title), meTooCount: Number(r.meTooCount), company: String(r.company) })),
  };
}
/** Türkiye saatine göre gün başına yayınlanan şikayet sayısı ("YYYY-MM-DD" → adet) */
export async function approvedPerLocalDay(): Promise<{ day: string; n: number }[]> {
  const rs = await d1().prepare(`SELECT date(${TS('"approvedAt"')}, '+3 hours') AS d, COUNT(*) AS n FROM "Complaint" WHERE "status" = 'APPROVED' AND "isSample" = 0 AND "approvedAt" IS NOT NULL GROUP BY d ORDER BY d`).all<Row>();
  return rs.results.filter((r) => r.d).map((r) => ({ day: String(r.d), n: Number(r.n) }));
}

export type RankComplaint = { id: string; title: string; meTooCount: number; company: string; companySlug: string };

export async function rankings(limit = 10): Promise<{ mostComplained: CompanyAgg[]; bestResponse: CompanyAgg[]; bestSatisfaction: CompanyAgg[]; mostMeToo: CompanyAgg[]; mostMeTooComplaints: RankComplaint[] }> {
  const db = d1();
  const [a, b, c, d, e] = await db.batch<Row>([
    db.prepare(AGG_SQL + 'GROUP BY co."id" HAVING total > 0 ORDER BY total DESC, co."name" ASC LIMIT ?1').bind(limit),
    db.prepare(AGG_SQL + 'GROUP BY co."id" HAVING total >= ?1 ORDER BY (answered * 1.0 / total) DESC, total DESC, co."name" ASC LIMIT ?2').bind(RANK_MIN_COMPLAINTS, limit),
    db.prepare(AGG_SQL + 'GROUP BY co."id" HAVING rated >= ?1 ORDER BY avgRating DESC, rated DESC, co."name" ASC LIMIT ?2').bind(RANK_MIN_RATINGS, limit),
    db.prepare(AGG_SQL + 'GROUP BY co."id" HAVING meToo > 0 ORDER BY meToo DESC, total DESC, co."name" ASC LIMIT ?1').bind(limit),
    db.prepare('SELECT c."id" AS id, c."title" AS title, c."meTooCount" AS meTooCount, co."name" AS companyName, co."slug" AS companySlug FROM "Complaint" c JOIN "Company" co ON co."id" = c."companyId" WHERE c."status" = \'APPROVED\' AND c."isSample" = 0 AND c."meTooCount" > 0 ORDER BY c."meTooCount" DESC, c."approvedAt" DESC LIMIT ?1').bind(limit),
  ]);
  return {
    mostComplained: a.results.map(agg), bestResponse: b.results.map(agg), bestSatisfaction: c.results.map(agg), mostMeToo: d.results.map(agg),
    mostMeTooComplaints: e.results.map((r) => ({ id: String(r.id), title: String(r.title), meTooCount: Number(r.meTooCount), company: String(r.companyName), companySlug: String(r.companySlug) })),
  };
}

// ---------- Premium firma istatistik paneli ----------
export type FirmDash = { weeks: { start: string; complaints: number; answered: number }[]; categories: { name: string; n: number }[]; waiting: { id: string; title: string; at: string }[] };
/** Son `weeks` haftanın (TR saati, Pzt başlangıç) yayınlanan/cevaplanan sayıları, kategori dağılımı, en uzun bekleyen cevapsız şikayetler */
export async function firmDashboard(companyId: string, weekStarts: Date[]): Promise<FirmDash> {
  const db = d1();
  const from = weekStarts[0].toISOString();
  const [rows, cats, wait] = await db.batch<Row>([
    db.prepare(`SELECT ${TS('c."approvedAt"')} AS at, EXISTS (SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1) AS ans FROM "Complaint" c WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND c."isSample" = 0 AND c."approvedAt" IS NOT NULL AND ${TS('c."approvedAt"')} >= datetime(?2)`).bind(companyId, from),
    db.prepare(`SELECT ca."name" AS name, COUNT(*) AS n FROM "Complaint" c JOIN "Category" ca ON ca."id" = c."categoryId" WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND c."isSample" = 0 GROUP BY ca."id" ORDER BY n DESC LIMIT 6`).bind(companyId),
    db.prepare(`SELECT c."id" AS id, c."title" AS title, ${TS('COALESCE(c."approvedAt", c."createdAt")')} AS at FROM "Complaint" c WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND c."isSample" = 0 AND c."resolved" = 0 AND NOT EXISTS (SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1) ORDER BY at ASC LIMIT 5`).bind(companyId),
  ]);
  const weeks = weekStarts.map((d) => ({ start: d.toISOString(), complaints: 0, answered: 0 }));
  for (const r of rows.results) {
    const t = Date.parse(String(r.at).replace(" ", "T") + "Z");
    let i = -1; for (let k = 0; k < weekStarts.length; k++) if (t >= weekStarts[k].getTime()) i = k;
    if (i >= 0) { weeks[i].complaints++; if (Number(r.ans)) weeks[i].answered++; }
  }
  return { weeks, categories: cats.results.map((r) => ({ name: String(r.name), n: Number(r.n) })), waiting: wait.results.map((r) => ({ id: String(r.id), title: String(r.title), at: String(r.at).replace(" ", "T") + "Z" })) };
}

// ---------- Premium firma kapağı ----------
/** Kullanıcının firması ve premium bitişi (API rotaları için) */
export async function userCompanyPremium(userId: string): Promise<{ companyId: string; premiumUntil: string | null; planTier: string | null; coverKey: string | null } | null> {
  const r = await d1().prepare('SELECT co."id" AS id, co."premiumUntil" AS pu, co."planTier" AS pt, co."coverKey" AS ck FROM "User" u JOIN "Company" co ON co."id" = u."companyId" WHERE u."id" = ?1').bind(userId).first<Row>();
  return r ? { companyId: String(r.id), premiumUntil: r.pu == null ? null : String(r.pu), planTier: r.pt == null ? null : String(r.pt), coverKey: r.ck ? String(r.ck) : null } : null;
}
export async function setCompanyCoverKey(companyId: string, key: string | null) {
  await d1().prepare('UPDATE "Company" SET "coverKey" = ?2 WHERE "id" = ?1').bind(companyId, key).run();
}

// ---------- Firma logosu ----------
export async function userCompanyId(userId: string): Promise<string | null> {
  const r = await d1().prepare('SELECT "companyId" AS c FROM "User" WHERE "id" = ?1').bind(userId).first<Row>();
  return r && r.c ? String(r.c) : null;
}

export async function companyLogoKey(companyId: string): Promise<{ exists: boolean; logoKey: string | null }> {
  const r = await d1().prepare('SELECT "logoKey" AS k FROM "Company" WHERE "id" = ?1').bind(companyId).first<Row>();
  return { exists: !!r, logoKey: r && r.k ? String(r.k) : null };
}

export async function setCompanyLogoKey(companyId: string, key: string | null) {
  await d1().prepare('UPDATE "Company" SET "logoKey" = ?2 WHERE "id" = ?1').bind(companyId, key).run();
}

// ---------- Sahiplenme belgeleri ----------
export async function insertClaimDoc(a: { name: string; originalName: string; contentType: string; size: number; userId: string }): Promise<string> {
  const id = "cdc" + crypto.randomUUID().replace(/-/g, "");
  await d1()
    .prepare('INSERT INTO "ClaimDocument" ("id", "name", "originalName", "contentType", "size", "userId", "createdAt") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(id, a.name, a.originalName, a.contentType, a.size, a.userId, new Date().toISOString())
    .run();
  return id;
}

export async function pendingClaimDocCount(userId: string): Promise<number> {
  const r = await d1().prepare('SELECT COUNT(*) AS n FROM "ClaimDocument" WHERE "userId" = ?1 AND "claimRequestId" IS NULL').bind(userId).first<Row>();
  return Number(r?.n ?? 0);
}

export async function staleClaimDocs(userId: string, olderThanMs: number): Promise<string[]> {
  const rs = await d1().prepare('SELECT "name" AS name FROM "ClaimDocument" WHERE "userId" = ?1 AND "claimRequestId" IS NULL AND "createdAt" < ?2 LIMIT 20').bind(userId, new Date(Date.now() - olderThanMs).toISOString()).all<Row>();
  return rs.results.map((r) => String(r.name));
}

export async function deleteClaimDocRow(name: string) {
  await d1().prepare('DELETE FROM "ClaimDocument" WHERE "name" = ?1').bind(name).run();
}

export async function claimDocById(id: string): Promise<{ name: string; originalName: string; contentType: string; size: number } | null> {
  const r = await d1().prepare('SELECT "name" AS name, "originalName" AS originalName, "contentType" AS contentType, "size" AS size FROM "ClaimDocument" WHERE "id" = ?1').bind(id).first<Row>();
  return r ? { name: String(r.name), originalName: String(r.originalName), contentType: String(r.contentType), size: Number(r.size) } : null;
}

/** Bu kullanıcıya ait, henüz başvuruya bağlanmamış belgeleri başvuruya bağlar; bağlanan sayısını döner. */
export async function attachClaimDocs(userId: string, claimRequestId: string, ids: string[]): Promise<number> {
  const clean = ids.filter((i) => /^[a-z0-9]{10,60}$/i.test(i)).slice(0, 3);
  if (!clean.length) return 0;
  const marks = clean.map((_, k) => `?${k + 3}`).join(",");
  const r = await d1().prepare(`UPDATE "ClaimDocument" SET "claimRequestId" = ?1 WHERE "userId" = ?2 AND "claimRequestId" IS NULL AND "id" IN (${marks})`).bind(claimRequestId, userId, ...clean).run();
  return Number(r.meta?.changes ?? 0);
}

/** Kullanıcının kendi, henüz başvuruya bağlanmamış belgesini siler ve dosya adını döner (yoksa null). */
export async function takeOwnPendingClaimDoc(userId: string, id: string): Promise<string | null> {
  const r = await d1().prepare('DELETE FROM "ClaimDocument" WHERE "id" = ?1 AND "userId" = ?2 AND "claimRequestId" IS NULL RETURNING "name" AS name').bind(id, userId).first<Row>();
  return r ? String(r.name) : null;
}

// ---------- Profil fotoğrafı ----------
export async function userAvatarKey(userId: string): Promise<string | null> {
  const r = await d1().prepare('SELECT "avatarKey" AS k FROM "User" WHERE "id" = ?1').bind(userId).first<Row>();
  return r && r.k ? String(r.k) : null;
}

export async function userCoverKey(userId: string): Promise<string | null> {
  const r = await d1().prepare('SELECT "coverKey" AS k FROM "User" WHERE "id" = ?1').bind(userId).first<Row>();
  return r && r.k ? String(r.k) : null;
}
export async function setUserCoverKey(userId: string, key: string | null) {
  await d1().prepare('UPDATE "User" SET "coverKey" = ?2 WHERE "id" = ?1').bind(userId, key).run();
}

export async function setUserAvatarKey(userId: string, key: string | null) {
  await d1().prepare('UPDATE "User" SET "avatarKey" = ?2 WHERE "id" = ?1').bind(userId, key).run();
}


// ---------- "Bana da oldu" ----------
export type MeTooState = { count: number; mine: boolean; isAuthor: boolean };

export async function myMeToos(userId: string, ids: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  if (!ids.length) return out;
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const marks = part.map((_, k) => `?${k + 2}`).join(",");
    const rs = await d1().prepare(`SELECT "complaintId" AS id FROM "MeToo" WHERE "userId" = ?1 AND "complaintId" IN (${marks})`).bind(userId, ...part).all<Row>();
    for (const r of rs.results) out.add(String(r.id));
  }
  return out;
}

export async function meTooState(complaintId: string, userId?: string | null): Promise<MeTooState | null> {
  const r = await d1()
    .prepare('SELECT "userId" AS author, "status" AS status, "meTooCount" AS n, "isSample" AS isSample FROM "Complaint" WHERE "id" = ?1')
    .bind(complaintId)
    .first<Row>();
  if (!r || String(r.status) !== "APPROVED" || Number(r.isSample) === 1) return null;
  let mine = false;
  if (userId) {
    mine = !!(await d1().prepare('SELECT 1 AS ok FROM "MeToo" WHERE "userId" = ?1 AND "complaintId" = ?2').bind(userId, complaintId).first<Row>());
  }
  return { count: Number(r.n ?? 0), mine, isAuthor: !!userId && String(r.author) === userId };
}

/** Aç/kapa. Benzersiz (userId, complaintId). Sayaç COUNT(*) ile yeniden yazılır (yarışlara dayanıklı). Yazar oy veremez. */
export async function toggleMeToo(userId: string, complaintId: string): Promise<MeTooState | { error: string; status: number }> {
  const c = await d1()
    .prepare('SELECT "userId" AS author, "status" AS status, "title" AS title, "meTooCount" AS n, "meTooNotifiedAt" AS notifiedAt, "meTooNotifiedCount" AS notifiedCount, "isSample" AS isSample FROM "Complaint" WHERE "id" = ?1')
    .bind(complaintId)
    .first<Row>();
  if (!c || String(c.status) !== "APPROVED" || Number(c.isSample) === 1) return { error: "Bu şikayete “Bana da oldu” denilemez.", status: 404 };
  if (String(c.author) === userId) return { error: "Kendi şikayetine “Bana da oldu” diyemezsin.", status: 403 };

  const ins = await d1()
    .prepare('INSERT OR IGNORE INTO "MeToo" ("id", "userId", "complaintId", "createdAt") VALUES (?1, ?2, ?3, ?4)')
    .bind("mt" + crypto.randomUUID().replace(/-/g, ""), userId, complaintId, new Date().toISOString())
    .run();
  const mine = (ins.meta.changes ?? 0) > 0;
  if (!mine) {
    await d1().prepare('DELETE FROM "MeToo" WHERE "userId" = ?1 AND "complaintId" = ?2').bind(userId, complaintId).run();
  }
  const cnt = await d1().prepare('SELECT COUNT(*) AS n FROM "MeToo" WHERE "complaintId" = ?1').bind(complaintId).first<Row>();
  const count = Number(cnt?.n ?? 0);
  await d1().prepare('UPDATE "Complaint" SET "meTooCount" = ?2 WHERE "id" = ?1').bind(complaintId, count).run();
  return { count, mine, isAuthor: false, title: String(c.title), authorId: String(c.author), notifiedAt: c.notifiedAt ? String(c.notifiedAt) : null, notifiedCount: Number(c.notifiedCount ?? 0) } as MeTooState & { title: string; authorId: string; notifiedAt: string | null; notifiedCount: number };
}

export async function markMeTooNotified(complaintId: string, count: number) {
  await d1().prepare('UPDATE "Complaint" SET "meTooNotifiedAt" = ?2, "meTooNotifiedCount" = ?3 WHERE "id" = ?1').bind(complaintId, new Date().toISOString(), count).run();
}

export async function insertNotification(n: { userId: string; type: string; title: string; body: string; link?: string | null }) {
  await d1()
    .prepare('INSERT INTO "Notification" ("id", "userId", "type", "title", "body", "link", "createdAt") VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind("nt" + crypto.randomUUID().replace(/-/g, ""), n.userId, n.type, n.title, n.body, n.link ?? null, new Date().toISOString())
    .run();
}


// ---------- Firma paketleri: Kurumsal vitrin, aylık özet, CSV dışa aktarma ----------
/** Ana sayfa "Güvenilir firmalar" vitrini: aktif KURUMSAL paketli firmalar (gerçek veri; yoksa boş). */
export async function showcaseCompanies(limit = 8): Promise<CompanyAgg[]> {
  const rs = await d1().prepare(AGG_SQL + `WHERE co."planTier" = 'KURUMSAL' AND co."premiumUntil" IS NOT NULL AND datetime(co."premiumUntil") > datetime('now') GROUP BY co."id" ORDER BY co."name" ASC LIMIT ?1`).bind(limit).all<Row>();
  return rs.results.map(agg);
}

export type MonthlyFirmStats = { published: number; answered: number; resolved: number; waiting: number };
/** [start, end) aralığında (UTC) yayınlanan şikayet sayısı, bunlardan cevaplanan, aralıkta çözülen ve şu an cevap bekleyen */
export async function monthlyFirmStats(companyId: string, start: Date, end: Date): Promise<MonthlyFirmStats> {
  const a = start.toISOString(), b = end.toISOString();
  const r = await d1().prepare(
    `SELECT
      (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND c."approvedAt" IS NOT NULL AND ${TS('c."approvedAt"')} >= datetime(?2) AND ${TS('c."approvedAt"')} < datetime(?3)) AS published,
      (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND c."approvedAt" IS NOT NULL AND ${TS('c."approvedAt"')} >= datetime(?2) AND ${TS('c."approvedAt"')} < datetime(?3) AND EXISTS (SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1)) AS answered,
      (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND c."resolved" = 1 AND c."resolvedAt" IS NOT NULL AND ${TS('c."resolvedAt"')} >= datetime(?2) AND ${TS('c."resolvedAt"')} < datetime(?3)) AS resolved,
      (SELECT COUNT(*) FROM "Complaint" c WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' AND NOT EXISTS (SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1)) AS waiting`,
  ).bind(companyId, a, b).first<Row>();
  return { published: Number(r?.published ?? 0), answered: Number(r?.answered ?? 0), resolved: Number(r?.resolved ?? 0), waiting: Number(r?.waiting ?? 0) };
}

export type ExportRow = { id: string; title: string; category: string; publishedAt: string; resolved: boolean; rating: number | null; views: number; meToo: number; replied: boolean };
/** Firmanın yayındaki şikayetleri (CSV için). Şikayetçi kimliği/IP/e-posta ASLA dahil edilmez. */
export async function firmComplaintsExport(companyId: string, limit = 5000): Promise<ExportRow[]> {
  const rs = await d1().prepare(
    `SELECT c."id" AS id, c."title" AS title, ca."name" AS category, ${TS('c."approvedAt"')} AS pub, c."resolved" AS resolved, c."rating" AS rating, c."views" AS views, c."meTooCount" AS meToo,
      EXISTS (SELECT 1 FROM "Reply" r WHERE r."complaintId" = c."id" AND r."isCompany" = 1) AS replied
     FROM "Complaint" c JOIN "Category" ca ON ca."id" = c."categoryId" WHERE c."companyId" = ?1 AND c."status" = 'APPROVED' ORDER BY ${TS('c."approvedAt"')} DESC LIMIT ?2`,
  ).bind(companyId, limit).all<Row>();
  return rs.results.map((r) => ({ id: String(r.id), title: String(r.title), category: String(r.category), publishedAt: r.pub ? String(r.pub) : "", resolved: !!Number(r.resolved), rating: r.rating == null ? null : Number(r.rating), views: Number(r.views ?? 0), meToo: Number(r.meToo ?? 0), replied: !!Number(r.replied) }));
}

/** Aktif paketli (herhangi bir paket) firmalar */
export async function paidCompanyIds(): Promise<{ id: string; name: string; slug: string; tier: string }[]> {
  const rs = await d1().prepare(`SELECT co."id" AS id, co."name" AS name, co."slug" AS slug, COALESCE(co."planTier", 'PROFESYONEL') AS tier FROM "Company" co WHERE co."premiumUntil" IS NOT NULL AND datetime(co."premiumUntil") > datetime('now') ORDER BY co."name" ASC LIMIT 1000`).all<Row>();
  return rs.results.map((r) => ({ id: String(r.id), name: String(r.name), slug: String(r.slug), tier: String(r.tier) }));
}


// ---------- Blog (D1 tablosu mevcut; migration oluşturulmaz) ----------
export type BlogArticleRow = { slug: string; category: string; title: string; description: string; body: string; faq: string | null; publishedAt: string };
export async function blogArticlesPage(opts: { category?: string; offset?: number; limit?: number } = {}): Promise<{ articles: BlogArticleRow[]; total: number; categories: string[] }> {
  const db = d1();
  const category = opts.category?.trim() || "";
  const offset = Math.max(0, opts.offset ?? 0);
  const limit = Math.min(50, Math.max(1, opts.limit ?? 12));
  const [rows, count, cats] = await db.batch<Row>([
    db.prepare('SELECT "slug","category","title","description","body","faq","publishedAt" FROM "BlogArticle" WHERE (?1 = \'\' OR "category" = ?1) ORDER BY "publishedAt" DESC, "title" ASC LIMIT ?2 OFFSET ?3').bind(category, limit, offset),
    db.prepare('SELECT COUNT(*) AS n FROM "BlogArticle" WHERE (?1 = \'\' OR "category" = ?1)').bind(category),
    db.prepare('SELECT DISTINCT "category" AS category FROM "BlogArticle" ORDER BY "category" COLLATE NOCASE'),
  ]);
  return {
    articles: rows.results.map((r) => ({ slug: String(r.slug), category: String(r.category), title: String(r.title), description: String(r.description), body: String(r.body), faq: r.faq == null ? null : String(r.faq), publishedAt: String(r.publishedAt ?? "2026-12-06") })),
    total: Number(count.results[0]?.n ?? 0),
    categories: cats.results.map((r) => String(r.category)),
  };
}
export async function blogArticle(slug: string): Promise<BlogArticleRow | null> {
  const r = await d1().prepare('SELECT "slug","category","title","description","body","faq","publishedAt" FROM "BlogArticle" WHERE "slug" = ?1').bind(slug).first<Row>();
  return r ? { slug: String(r.slug), category: String(r.category), title: String(r.title), description: String(r.description), body: String(r.body), faq: r.faq == null ? null : String(r.faq), publishedAt: String(r.publishedAt ?? "2026-12-06") } : null;
}
export async function relatedBlogArticles(slug: string, category: string, limit = 3): Promise<Pick<BlogArticleRow, "slug" | "title" | "description" | "category" | "publishedAt">[]> {
  const rs = await d1().prepare('SELECT "slug","title","description","category","publishedAt" FROM "BlogArticle" WHERE "category" = ?1 AND "slug" <> ?2 ORDER BY "publishedAt" DESC LIMIT ?3').bind(category, slug, Math.min(3, Math.max(1, limit))).all<Row>();
  return rs.results.map((r) => ({ slug: String(r.slug), title: String(r.title), description: String(r.description), category: String(r.category), publishedAt: String(r.publishedAt ?? "2026-12-06") }));
}
export async function blogArticlesForSitemap(): Promise<{ slug: string; publishedAt: string }[]> {
  const rs = await d1().prepare('SELECT "slug","publishedAt" FROM "BlogArticle" ORDER BY "publishedAt" DESC').all<Row>();
  return rs.results.map((r) => ({ slug: String(r.slug), publishedAt: String(r.publishedAt ?? "2026-12-06") }));
}
