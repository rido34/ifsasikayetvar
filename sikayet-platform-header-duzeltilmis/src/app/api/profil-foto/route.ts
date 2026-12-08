import { rateLimitRaw, sessionUserRaw, setUserAvatarKey, userAvatarKey } from "@/lib/rawdb";
import { LIMITS } from "@/lib/ratelimit";
import { sanitizeImage } from "@/lib/image";
import { MAX_AVATAR_BYTES, randomName, readBodyLimited } from "@/lib/media";
import { deleteUpload, putUpload, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Profil fotoğrafı: ham gövde (JPG/PNG/WEBP, en çok 2 MB). Tarayıcı fotoğrafı yüklemeden önce 256×256'ya küçültüp yeniden kodlar
// (EXIF/GPS zaten düşer); sunucu yine de türü doğrular ve üst veriyi temizler. Yalnızca oturum sahibi kendi fotoğrafını değiştirir.
export async function POST(req: Request) {
  if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu an kapalı." }, 404);
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) return json({ error: "Dosya boyutu belirsiz." }, 411);
  if (len > MAX_AVATAR_BYTES) return json({ error: "Fotoğraf en fazla 2 MB olabilir." }, 413);
  const limited = await rateLimitRaw(LIMITS.avatar.label, `avatar:u:${user.id}`, LIMITS.avatar.limit, LIMITS.avatar.windowSec);
  if (limited) return json({ error: limited }, 429);
  const body = await readBodyLimited(req, MAX_AVATAR_BYTES);
  if (!body) return json({ error: "Fotoğraf en fazla 2 MB olabilir." }, 413);
  const clean = sanitizeImage(body);
  if (!clean) return json({ error: "Fotoğraf JPG, PNG veya WEBP olmalı." }, 415);
  const name = randomName(clean.ext);
  await putUpload(`avatars/${name}`, clean.bytes, clean.type);
  const prev = await userAvatarKey(user.id);
  await setUserAvatarKey(user.id, name);
  if (prev) await deleteUpload(`avatars/${prev}`).catch(() => {});
  return json({ ok: true, avatarKey: name });
}

export async function DELETE(req: Request) {
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Giriş yapmalısınız." }, 401);
  const prev = await userAvatarKey(user.id);
  await setUserAvatarKey(user.id, null);
  if (prev) await deleteUpload(`avatars/${prev}`).catch(() => {});
  return json({ ok: true });
}
