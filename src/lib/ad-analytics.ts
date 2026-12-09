import { getCloudflareContext } from "@opennextjs/cloudflare";
import { rateLimitRaw } from "@/lib/rawdb";

type Row = Record<string, unknown>;
const VALID_SLOTS = new Set([
  "global-top","global-bottom","global-left","global-right",
  "home-top","home-middle","home-bottom","home-footer",
  "packages-top","packages-bottom",
  "contact-top","contact-bottom","help-top","help-bottom","legal-top","legal-bottom",
]);

function database() {
  return (getCloudflareContext().env as unknown as { DB: D1Database }).DB;
}

export function isAdSlot(value: string): boolean {
  return VALID_SLOTS.has(value);
}

export async function recordAdEvent(slot: string, eventType: "impression" | "click", request: Request) {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const key = Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2,"0")).join("");
  const limited = await rateLimitRaw("Çok sık reklam etkinliği gönderildi", `ad-event:${key}`, 180, 60);
  if (limited) return false;
  await database().prepare('INSERT INTO "AdEvent" ("id","slot","eventType","createdAt") VALUES (?1,?2,?3,?4)')
    .bind("ae" + crypto.randomUUID().replace(/-/g,""), slot, eventType, new Date().toISOString()).run();
  return true;
}

export async function getAdAnalytics(days = 30) {
  const safeDays = Math.max(1, Math.min(90, Math.floor(days)));
  const since = new Date(Date.now() - safeDays * 86400000).toISOString();
  const db = database();
  const [totals, bySlot, daily] = await Promise.all([
    db.prepare('SELECT "eventType", COUNT(*) AS total FROM "AdEvent" WHERE "createdAt" >= ?1 GROUP BY "eventType"').bind(since).all<Row>(),
    db.prepare('SELECT "slot", SUM(CASE WHEN "eventType" = \'impression\' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN "eventType" = \'click\' THEN 1 ELSE 0 END) AS clicks FROM "AdEvent" WHERE "createdAt" >= ?1 GROUP BY "slot" ORDER BY impressions DESC').bind(since).all<Row>(),
    db.prepare('SELECT substr("createdAt",1,10) AS day, SUM(CASE WHEN "eventType" = \'impression\' THEN 1 ELSE 0 END) AS impressions, SUM(CASE WHEN "eventType" = \'click\' THEN 1 ELSE 0 END) AS clicks FROM "AdEvent" WHERE "createdAt" >= ?1 GROUP BY substr("createdAt",1,10) ORDER BY day DESC LIMIT 90').bind(since).all<Row>(),
  ]);
  const count = (type: string) => Number(totals.results.find((r) => r.eventType === type)?.total ?? 0);
  return {
    days: safeDays,
    impressions: count("impression"),
    clicks: count("click"),
    bySlot: bySlot.results.map((r) => ({ slot:String(r.slot), impressions:Number(r.impressions ?? 0), clicks:Number(r.clicks ?? 0) })),
    daily: daily.results.map((r) => ({ day:String(r.day), impressions:Number(r.impressions ?? 0), clicks:Number(r.clicks ?? 0) })),
  };
}

export async function createAdInquiry(input: { company:string; contactName:string; email:string; phone:string; website:string; message:string; requestedPlacement:string }) {
  const now = new Date().toISOString();
  const id = "ai" + crypto.randomUUID().replace(/-/g,"");
  await database().prepare('INSERT INTO "AdInquiry" ("id","company","contactName","email","phone","website","message","requestedPlacement","status","createdAt","updatedAt") VALUES (?1,?2,?3,?4,?5,?6,?7,?8,\'PENDING\',?9,?9)')
    .bind(id,input.company,input.contactName,input.email,input.phone || null,input.website || null,input.message,input.requestedPlacement || null,now).run();
  return id;
}

export async function listAdInquiries() {
  const result = await database().prepare('SELECT "id","company","contactName","email","phone","website","message","requestedPlacement","status","createdAt" FROM "AdInquiry" ORDER BY CASE "status" WHEN \'PENDING\' THEN 0 ELSE 1 END, "createdAt" DESC LIMIT 200').all<Row>();
  return result.results.map((r) => ({ id:String(r.id), company:String(r.company), contactName:String(r.contactName), email:String(r.email), phone:r.phone ? String(r.phone) : "", website:r.website ? String(r.website) : "", message:String(r.message), requestedPlacement:r.requestedPlacement ? String(r.requestedPlacement) : "", status:String(r.status), createdAt:String(r.createdAt) }));
}

export async function updateAdInquiryStatus(id:string,status:"CONTACTED"|"APPROVED"|"REJECTED") {
  await database().prepare('UPDATE "AdInquiry" SET "status"=?2,"updatedAt"=?3 WHERE "id"=?1').bind(id,status,new Date().toISOString()).run();
}
