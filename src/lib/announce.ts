import { getCloudflareContext } from "@opennextjs/cloudflare";
import { mailEnabled, sendMail } from "@/lib/mail";
import { appUrl, SITE_NAME } from "@/config/site";
import type { Audience } from "@/lib/text";

// Toplu duyuru: alıcılara site içi bildirim (Notification, type ANNOUNCEMENT) yazılır. Prisma yerine ham D1:
// INSERT … SELECT ile satırlar veritabanında üretilir (istek başına tek tek sorgu yok); kullanıcılar rowid aralıklarıyla
// CHUNK'lık parçalar hâlinde işlenir, böylece tek ifade D1 süre/boyut sınırlarına takılmaz.
const CHUNK = 2000;
// E-posta (yalnızca EMAIL_ENABLED=true ve sağlayıcı bağlıyken): Workers alt istek sınırı nedeniyle tek gönderimde en çok bu kadar.
const EMAIL_CAP = 40;

const FILTER: Record<Audience, string> = {
  ALL: "1 = 1",
  MEMBERS: `"companyId" IS NULL AND "role" = 'USER'`,
  COMPANIES: `"companyId" IS NOT NULL`,
};

function d1() {
  return (getCloudflareContext().env as unknown as { DB: D1Database }).DB;
}

export async function sendAnnouncement(a: { adminId: string; title: string; body: string; audience: Audience }) {
  const db = d1();
  const where = FILTER[a.audience];
  const now = new Date().toISOString();
  const id = `ann${crypto.randomUUID().replace(/-/g, "").slice(0, 22)}`;
  let last = 0;
  let recipients = 0;
  for (;;) {
    const r = await db
      .prepare(`SELECT max(rid) AS hi, count(*) AS n FROM (SELECT rowid AS rid FROM "User" WHERE ${where} AND rowid > ?1 ORDER BY rowid LIMIT ${CHUNK})`)
      .bind(last)
      .first<{ hi: number | null; n: number }>();
    if (!r || !r.n || r.hi == null) break;
    const ins = await db
      .prepare(
        `INSERT INTO "Notification" ("id","userId","type","title","body","link","createdAt")
         SELECT 'n' || lower(hex(randomblob(12))), "id", 'ANNOUNCEMENT', ?1, ?2, NULL, ?3 FROM "User" WHERE ${where} AND rowid > ?4 AND rowid <= ?5`,
      )
      .bind(a.title, a.body, now, last, r.hi)
      .run();
    recipients += ins.meta.changes ?? r.n;
    last = r.hi;
    if (r.n < CHUNK) break;
  }

  let emailed = 0;
  let emailStatus = "SKIPPED_OFF";
  if (mailEnabled()) {
    const rows = await db
      .prepare(`SELECT "email" AS email, "name" AS name FROM "User" WHERE ${where} AND COALESCE("announceEmail", 1) = 1 AND "emailVerified" IS NOT NULL ORDER BY rowid LIMIT ${EMAIL_CAP + 1}`)
      .all<{ email: string; name: string }>();
    const list = rows.results ?? [];
    for (const u of list.slice(0, EMAIL_CAP)) {
      const ok = await sendMail(
        u.email,
        `${SITE_NAME} - Duyuru: ${a.title}`,
        `Merhaba ${u.name},\n\n${a.body}\n\n${appUrl()}/profil\n\n--\nDuyuru e-postalarını profil sayfandaki "Duyuruları e-posta ile al" seçeneğinden kapatabilirsin: ${appUrl()}/profil\n`,
      );
      if (ok) emailed++;
    }
    emailStatus = list.length > EMAIL_CAP ? "PARTIAL" : "SENT";
  }

  await db
    .prepare(`INSERT INTO "Announcement" ("id","adminId","title","body","audience","recipients","emailed","emailStatus","createdAt") VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`)
    .bind(id, a.adminId, a.title, a.body, a.audience, recipients, emailed, emailStatus, now)
    .run();
  return { id, recipients, emailed, emailStatus };
}

export async function countAudience(audience: Audience) {
  const r = await d1().prepare(`SELECT count(*) AS n FROM "User" WHERE ${FILTER[audience]}`).first<{ n: number }>();
  return Number(r?.n ?? 0);
}
