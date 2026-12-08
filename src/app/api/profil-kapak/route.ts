import { isVerified } from "@/lib/verified";
import { rateLimitRaw, sessionUserRaw, setUserCoverKey, userCoverKey } from "@/lib/rawdb";
import { LIMITS } from "@/lib/ratelimit";
import { sanitizeImage } from "@/lib/image";
import { MAX_COVER_BYTES, randomName, readBodyLimited } from "@/lib/media";
import { deleteUpload, putUpload, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Kapak fotoğrafı (Doğrulanmış üye ayrıcalığı): ham gövde (JPG/PNG/WEBP, en çok 3 MB). Tarayıcı 1200 px genişliğe küçültüp yeniden kodlar
// (EXIF/GPS düşer); sunucu yine de türü doğrular ve üst veriyi temizler. Yalnızca oturum sahibi kendi kapağını değiştirir.
export async function POST(req: Request) {
  if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu an kapalı." }, 404);
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  if (!isVerified(user.verifiedUntil)) return json({ error: "Kapak fotoğrafı, aktif mavi tikli (Doğrulanmış üye) hesaplara açıktır." }, 403);
  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) return json({ error: "Dosya boyutu belirsiz." }, 411);
  if (len > MAX_COVER_BYTES) return json({ error: "Kapak fotoğrafı en fazla 3 MB olabilir." }, 413);
  const limited = await rateLimitRaw(LIMITS.cover.label, `cover:u:${user.id}`, LIMITS.cover.limit, LIMITS.cover.windowSec);
  if (limited) return json({ error: limited }, 429);
  const body = await readBodyLimited(req, MAX_COVER_BYTES);
  if (!body) return json({ error: "Kapak fotoğrafı en fazla 3 MB olabilir." }, 413);
  const clean = sanitizeImage(body);
  if (!clean) return json({ error: "Fotoğraf JPG, PNG veya WEBP olmalı." }, 415);
  const name = randomName(clean.ext);
  await putUpload(`covers/${name}`, clean.bytes, clean.type);
  const prev = await userCoverKey(user.id);
  await setUserCoverKey(user.id, name);
  if (prev) await deleteUpload(`covers/${prev}`).catch(() => {});
  return json({ ok: true, coverKey: name });
}

export async function DELETE(req: Request) {
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  const prev = await userCoverKey(user.id);
  await setUserCoverKey(user.id, null);
  if (prev) await deleteUpload(`covers/${prev}`).catch(() => {});
  return json({ ok: true });
}
