import { requireAdmin } from "@/lib/session";
import { randomName, sniffVideo } from "@/lib/media";
import { putUploadStream, uploadsEnabled, deleteUpload } from "@/lib/storage";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Video gövdesi multipart/form-data olarak parse edilmez; doğrudan R2'ye akıtılır.
// Böylece dosyanın tamamı Worker belleğinde arrayBuffer() ile tutulmaz.
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!uploadsEnabled()) return Response.json({ error: "Video depolama şu anda etkin değil." }, { status: 503 });

  const length = Number(req.headers.get("content-length") ?? 0);
  if (!Number.isSafeInteger(length) || length <= 0) {
    return Response.json({ error: "Video boyutu okunamadı veya dosya boş." }, { status: 411 });
  }
  if (!req.body) return Response.json({ error: "Video içeriği gönderilmedi." }, { status: 400 });

  let title = "";
  let description = "";
  try {
    title = decodeURIComponent(req.headers.get("x-video-title") ?? "").trim();
    description = decodeURIComponent(req.headers.get("x-video-description") ?? "").trim();
  } catch {
    return Response.json({ error: "Video bilgileri geçersiz." }, { status: 400 });
  }
  if (!title || title.length > 120) return Response.json({ error: "Başlık 1–120 karakter olmalı." }, { status: 400 });
  if (description.length > 3000) return Response.json({ error: "Açıklama en fazla 3000 karakter olabilir." }, { status: 400 });

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let headLength = 0;
  try {
    while (headLength < 64) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      headLength += value.length;
    }
    if (headLength === 0) return Response.json({ error: "Video dosyası boş." }, { status: 400 });

    const head = new Uint8Array(headLength);
    let offset = 0;
    for (const chunk of chunks) { head.set(chunk, offset); offset += chunk.length; }
    const kind = sniffVideo(head.subarray(0, 64));
    if (!kind) {
      await reader.cancel().catch(() => {});
      return Response.json({ error: "Yalnızca geçerli MP4, MOV veya WEBM videoları yüklenebilir." }, { status: 415 });
    }

    const storageKey = randomName(kind.ext);
    try {
      await putUploadStream(storageKey, head, reader, length, kind.type);
      const video = await db.tvVideo.create({
        data: { title, description, storageKey, contentType: kind.type, status: "PUBLISHED", createdById: admin.id },
      });
      return Response.json(
        { ok: true, video: { id: video.id, title: video.title, publishedAt: video.publishedAt, url: `/api/tv/video/${storageKey}` } },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      await deleteUpload(storageKey).catch(() => {});
      throw error;
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
}
