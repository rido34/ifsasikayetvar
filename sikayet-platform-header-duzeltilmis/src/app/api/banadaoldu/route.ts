import { verificationRequired } from "@/lib/access";
import { mailEnabled, sendMail } from "@/lib/mail";
import { meTooNotifyText, shouldNotifyMeToo } from "@/lib/metoo";
import { LIMITS } from "@/lib/ratelimit";
import { insertNotification, markMeTooNotified, rateLimitRaw, sessionUserRaw, toggleMeToo } from "@/lib/rawdb";
import { appUrl, SITE_NAME } from "@/config/site";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** "Bana da oldu" aç/kapa. Gövde: { id: şikayetId }. Oy verenin kimliği dönülmez, yalnızca sayı + mine. */
export async function POST(req: Request) {
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "“Bana da oldu” demek için giriş yapmalısınız.", status: "auth" }, 401);
  if (!user.emailVerified && verificationRequired()) return json({ error: "Önce e-posta adresinizi doğrulamalısınız." }, 403);
  let b: { id?: unknown };
  try { b = await req.json(); } catch { return json({ error: "Geçersiz istek." }, 400); }
  const id = typeof b.id === "string" && b.id.length > 0 && b.id.length <= 64 ? b.id : null;
  if (!id) return json({ error: "Geçersiz istek." }, 400);
  const lim = LIMITS.metoo;
  const limited = await rateLimitRaw(lim.label, `metoo:u:${user.id}`, lim.limit, lim.windowSec);
  if (limited) return json({ error: limited }, 429);
  const r = await toggleMeToo(user.id, id);
  if ("error" in r) return json({ error: r.error }, r.status);
  if (r.mine && "authorId" in r && r.authorId) {
    const extra = r as typeof r & { title: string; authorId: string; notifiedAt: string | null; notifiedCount: number };
    try {
      if (shouldNotifyMeToo({ count: r.count, notifiedCount: extra.notifiedCount, notifiedAt: extra.notifiedAt })) {
        const msg = meTooNotifyText(extra.title, r.count, r.count - extra.notifiedCount);
        await insertNotification({ userId: extra.authorId, type: "ME_TOO", title: msg.title, body: msg.body, link: `/sikayet/${id}` });
        await markMeTooNotified(id, r.count);
        if (mailEnabled()) {
          const u = await (getCloudflareContext().env as unknown as { DB: D1Database }).DB
            .prepare('SELECT "email" AS email, "name" AS name, "notifyEmail" AS notifyEmail FROM "User" WHERE "id" = ?1')
            .bind(extra.authorId)
            .first<{ email: string; name: string; notifyEmail: number | null }>();
          if (u && Number(u.notifyEmail) !== 0) {
            await sendMail(u.email, `${SITE_NAME} - ${msg.title}`, `Merhaba ${u.name},\n\n${msg.body}\n\nGörüntüle: ${appUrl()}/sikayet/${id}\n`);
          }
        }
      }
    } catch (e) {
      console.error("[metoo] bildirim hatası", e);
    }
  }
  return json({ count: r.count, mine: r.mine });
}
