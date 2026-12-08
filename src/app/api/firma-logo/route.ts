import { companyLogoKey, rateLimitRaw, sessionUserRaw, setCompanyLogoKey, userCompanyId } from "@/lib/rawdb";
import { LIMITS } from "@/lib/ratelimit";
import { sanitizeImage } from "@/lib/image";
import { MAX_LOGO_BYTES, randomName, readBodyLimited } from "@/lib/media";
import { deleteUpload, putUpload, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Firma logosu yükleme: ham gövde (JPG/PNG/WEBP, en çok 2 MB). Yetki: o firmanın onaylı yetkilisi VEYA yönetici (?firma=<id>).
async function authorize(req: Request): Promise<{ companyId: string; userId: string } | Response> {
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  const wanted = new URL(req.url).searchParams.get("firma") || "";
  const own = await userCompanyId(user.id);
  const companyId = user.role === "ADMIN" ? wanted || own : own;
  if (!companyId) return json({ error: "Firma bulunamadı." }, 403);
  if (user.role !== "ADMIN" && wanted && wanted !== own) return json({ error: "Bu firma için yetkiniz yok." }, 403);
  if (!(await companyLogoKey(companyId)).exists) return json({ error: "Firma bulunamadı." }, 404);
  return { companyId, userId: user.id };
}

export async function POST(req: Request) {
  if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu an kapalı." }, 404);
  const a = await authorize(req);
  if (a instanceof Response) return a;
  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) return json({ error: "Dosya boyutu belirsiz." }, 411);
  if (len > MAX_LOGO_BYTES) return json({ error: "Logo en fazla 2 MB olabilir." }, 413);
  const limited = await rateLimitRaw(LIMITS.logo.label, `logo:u:${a.userId}`, LIMITS.logo.limit, LIMITS.logo.windowSec);
  if (limited) return json({ error: limited }, 429);
  const body = await readBodyLimited(req, MAX_LOGO_BYTES);
  if (!body) return json({ error: "Logo en fazla 2 MB olabilir." }, 413);
  const clean = sanitizeImage(body); // EXIF/GPS temizlenir
  if (!clean) return json({ error: "Logo JPG, PNG veya WEBP olmalı." }, 415);
  const name = randomName(clean.ext);
  await putUpload(`logos/${name}`, clean.bytes, clean.type);
  const prev = (await companyLogoKey(a.companyId)).logoKey;
  await setCompanyLogoKey(a.companyId, name);
  if (prev) await deleteUpload(`logos/${prev}`).catch(() => {});
  return json({ ok: true, logoKey: name, url: `/api/logo/${name}` });
}

export async function DELETE(req: Request) {
  const a = await authorize(req);
  if (a instanceof Response) return a;
  const prev = (await companyLogoKey(a.companyId)).logoKey;
  await setCompanyLogoKey(a.companyId, null);
  if (prev) await deleteUpload(`logos/${prev}`).catch(() => {});
  return json({ ok: true });
}
