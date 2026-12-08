import { verificationRequired } from "@/lib/access";
import { LIMITS } from "@/lib/ratelimit";
import { guestUploadOwnerId, insertAttachment, pendingAttachmentCounts, rateLimitRaw, sessionUserRaw, staleOrphans } from "@/lib/rawdb";
import { sanitizeImage } from "@/lib/image";
import { isVerified } from "@/lib/verified";
import { photoLimit, MAX_PHOTO_BYTES, MAX_VIDEOS, MAX_VIDEO_BYTES, randomName, sniffVideo } from "@/lib/media";
import { deleteAttachmentRow } from "@/lib/rawdb";
import { deleteUpload, putUpload, putUploadStream, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Tek dosya yükleme (Prisma'sız, bkz. rawdb.ts): istek gövdesi ham dosyadır (multipart değil). Bu sayede video belleğe alınmadan R2'ye akıtılır.
// Dönen id, şikayet formunda "attachment" alanı olarak gönderilir; şikayet oluşturulana kadar ek "sahipsiz"dir.
export async function POST(req: Request) {
  if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu an kapalı." }, 404);
  const user = await sessionUserRaw(req);
  if (user && !user.emailVerified && verificationRequired()) return json({ error: "Önce e-posta adresinizi doğrulamalısınız." }, 403);
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const ownerId = user?.id ?? await guestUploadOwnerId(ip);

  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) return json({ error: "Dosya boyutu belirsiz." }, 411);
  if (len > MAX_VIDEO_BYTES) return json({ error: "Dosya en fazla 50 MB olabilir (fotoğraf 5 MB, video 50 MB)." }, 413);
  if (!req.body) return json({ error: "Dosya boş." }, 400);

  const lim = LIMITS.upload;
  const limited = await rateLimitRaw(lim.label, user ? `upload:u:${user.id}` : `upload:guest:${ip}`, user ? lim.limit : 20, lim.windowSec);
  if (limited) return json({ error: limited }, 429);

  // 24 saatten eski sahipsiz ekleri temizle (kullanıcının kendi)
  for (const n of await staleOrphans(ownerId, 86400_000)) { await deleteUpload(n).catch(() => {}); await deleteAttachmentRow(n).catch(() => {}); }

  // İlk parçayı oku (imza kontrolü için en az 64 bayt ya da dosya sonu)
  const reader = req.body.getReader();
  let head = new Uint8Array(0);
  let ended = false;
  while (head.length < 64 && !ended) {
    const { done, value } = await reader.read();
    if (done) { ended = true; break; }
    const n = new Uint8Array(head.length + value.length); n.set(head); n.set(value, head.length); head = n;
  }
  if (head.length < 16) return json({ error: "Dosya geçersiz." }, 400);

  const video = sniffVideo(head);
  const pending = await pendingAttachmentCounts(ownerId);

  if (video) {
    if (len > MAX_VIDEO_BYTES) return json({ error: "Video en fazla 50 MB olabilir." }, 413);
    if (pending.VIDEO >= MAX_VIDEOS) return json({ error: "Şikayet başına en fazla 1 video eklenebilir." }, 400);
    const name = randomName(video.ext);
    try {
      await putUploadStream(name, head, reader, len, video.type);
    } catch {
      await deleteUpload(name).catch(() => {});
      return json({ error: "Video yüklenemedi. Dosya eksik ya da bozuk olabilir." }, 400);
    }
    const id = await insertAttachment({ name, kind: "VIDEO", contentType: video.type, size: len, userId: ownerId });
    return json({ id, name, kind: "VIDEO", url: `/api/uploads/${name}` });
  }

  // Fotoğraf
  if (len > MAX_PHOTO_BYTES) return json({ error: "Fotoğraf en fazla 5 MB olabilir. (Video için MP4, WEBM veya MOV kullanın.)" }, 413);
  const maxPhotos = user ? photoLimit(isVerified(user.verifiedUntil)) : 5; // Misafir: 5, doğrulanmış üye: 10
  if (pending.PHOTO >= maxPhotos) return json({ error: `Şikayet başına en fazla ${maxPhotos} fotoğraf eklenebilir.${maxPhotos === 5 ? " Doğrulanmış üyeler (mavi tik) 10 fotoğraf ekleyebilir." : ""}` }, 400);
  const parts: Uint8Array[] = [head];
  let total = head.length;
  while (!ended) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_PHOTO_BYTES) return json({ error: "Fotoğraf en fazla 5 MB olabilir." }, 413);
    parts.push(value);
  }
  const all = new Uint8Array(total);
  let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  const clean = sanitizeImage(all); // EXIF/GPS temizlenir
  if (!clean) return json({ error: "Dosya JPG, PNG, WEBP (fotoğraf) veya MP4, WEBM, MOV (video) olmalı." }, 415);
  const name = randomName(clean.ext);
  await putUpload(name, clean.bytes, clean.type);
  const id = await insertAttachment({ name, kind: "PHOTO", contentType: clean.type, size: clean.bytes.length, userId: ownerId });
  return json({ id, name, kind: "PHOTO", url: `/api/uploads/${name}` });
}
