import { activeTier } from "@/lib/plans";
import { rateLimitRaw, sessionUserRaw, setCompanyCoverKey, userCompanyPremium } from "@/lib/rawdb";
import { LIMITS } from "@/lib/ratelimit";
import { sanitizeImage } from "@/lib/image";
import { MAX_COVER_BYTES, randomName, readBodyLimited } from "@/lib/media";
import { deleteUpload, putUpload, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Firma sayfası kapak görseli (Premium firma ayrıcalığı). Profil kapağıyla aynı kurallar: JPG/PNG/WEBP, en çok 3 MB, üst veri temizlenir.
// Yalnızca firmanın onaylı üyesi ve yalnızca premium aktifken.
export async function POST(req: Request) {
  if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu an kapalı." }, 404);
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  const co = await userCompanyPremium(user.id);
  if (!co) return json({ error: "Firma hesabı bulunamadı." }, 403);
  if (!activeTier({ premiumUntil: co.premiumUntil ? new Date(co.premiumUntil) : null, planTier: co.planTier })) return json({ error: "Firma kapak görseli, ücretli firma paketlerine (Standart ve üstü) dahildir." }, 403);
  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) return json({ error: "Dosya boyutu belirsiz." }, 411);
  if (len > MAX_COVER_BYTES) return json({ error: "Kapak görseli en fazla 3 MB olabilir." }, 413);
  const limited = await rateLimitRaw(LIMITS.cover.label, `fcover:u:${user.id}`, LIMITS.cover.limit, LIMITS.cover.windowSec);
  if (limited) return json({ error: limited }, 429);
  const body = await readBodyLimited(req, MAX_COVER_BYTES);
  if (!body) return json({ error: "Kapak görseli en fazla 3 MB olabilir." }, 413);
  const clean = sanitizeImage(body);
  if (!clean) return json({ error: "Görsel JPG, PNG veya WEBP olmalı." }, 415);
  const name = randomName(clean.ext);
  await putUpload(`covers/${name}`, clean.bytes, clean.type);
  await setCompanyCoverKey(co.companyId, name);
  if (co.coverKey) await deleteUpload(`covers/${co.coverKey}`).catch(() => {});
  return json({ ok: true, coverKey: name });
}

export async function DELETE(req: Request) {
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  const co = await userCompanyPremium(user.id);
  if (!co) return json({ error: "Firma hesabı bulunamadı." }, 403);
  await setCompanyCoverKey(co.companyId, null);
  if (co.coverKey) await deleteUpload(`covers/${co.coverKey}`).catch(() => {});
  return json({ ok: true });
}
