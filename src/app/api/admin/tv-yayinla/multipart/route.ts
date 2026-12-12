import { requireAdmin } from "@/lib/session";
import { randomName, sniffVideo } from "@/lib/media";
import { uploadsEnabled } from "@/lib/storage";
import { db } from "@/lib/db";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";
const PART_SIZE_MIN = 5 * 1024 * 1024;
const MAX_PARTS = 10_000;

function bucket(): R2Bucket {
  return (getCloudflareContext().env as unknown as { UPLOADS: R2Bucket }).UPLOADS;
}
function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!uploadsEnabled()) return jsonError("Video depolama etkin değil.", 503);
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== "string") return jsonError("Geçersiz işlem.");
  if (body.action === "create") {
    const title = String(body.title ?? "").trim();
    const description = String(body.description ?? "").trim();
    const size = Number(body.size);
    const mime = String(body.mime ?? "");
    if (!title || title.length > 120) return jsonError("Başlık 1–120 karakter olmalı.");
    if (description.length > 3000) return jsonError("Açıklama en fazla 3000 karakter olabilir.");
    if (!Number.isSafeInteger(size) || size <= 0) return jsonError("Dosya boyutu geçersiz.");
    const types = { "video/mp4": ".mp4", "video/quicktime": ".mov", "video/webm": ".webm" } as const;
    const ext = types[mime as keyof typeof types];
    if (!ext) return jsonError("Yalnızca MP4, MOV veya WEBM yüklenebilir.", 415);
    const partSize = Math.max(16 * 1024 * 1024, PART_SIZE_MIN);
    const partCount = Math.ceil(size / partSize);
    if (partCount > MAX_PARTS) return jsonError("Bu yükleme akışının parça sınırı aşılıyor. Dosyayı daha küçük parçalara bölerek veya daha yüksek kapasiteli doğrudan R2 yükleme yöntemiyle yüklemek gerekir.", 413);
    const key = randomName(ext);
    const upload = await bucket().createMultipartUpload(key, { httpMetadata: { contentType: mime } });
    return Response.json({ key, uploadId: upload.uploadId, partSize, partCount }, { headers: { "Cache-Control": "no-store" } });
  }
  if (body.action === "complete") {
    const key = String(body.key ?? "");
    const uploadId = String(body.uploadId ?? "");
    const title = String(body.title ?? "").trim();
    const description = String(body.description ?? "").trim();
    const parts = body.parts;
    if (!/^[a-f0-9]{32}\.(mp4|mov|webm)$/.test(key) || !uploadId || !title || title.length > 120 || description.length > 3000 || !Array.isArray(parts) || parts.length < 1 || parts.length > MAX_PARTS) return jsonError("Yükleme bilgileri geçersiz.");
    const validParts = parts.every((p) => p && Number.isInteger(p.partNumber) && p.partNumber >= 1 && p.partNumber <= MAX_PARTS && typeof p.etag === "string");
    if (!validParts) return jsonError("Video parçaları doğrulanamadı.");
    const upload = bucket().resumeMultipartUpload(key, uploadId);
    const object = await upload.complete(parts as R2UploadedPart[]);
    try {
      const contentType = key.endsWith(".webm") ? "video/webm" : key.endsWith(".mov") ? "video/quicktime" : "video/mp4";
      const video = await db.tvVideo.create({ data: { title, description, storageKey: key, contentType, status: "PUBLISHED", createdById: admin.id } });
      return Response.json({ ok: true, video: { id: video.id, title: video.title, url: `/api/tv/video/${key}` }, etag: object.httpEtag }, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      await bucket().delete(key).catch(() => {});
      throw error;
    }
  }
  return jsonError("Bilinmeyen işlem.");
}

export async function PUT(req: Request) {
  await requireAdmin();
  if (!uploadsEnabled()) return jsonError("Video depolama etkin değil.", 503);
  const url = new URL(req.url);
  const key = url.searchParams.get("key") ?? "";
  const uploadId = url.searchParams.get("uploadId") ?? "";
  const partNumber = Number(url.searchParams.get("partNumber"));
  if (!/^[a-f0-9]{32}\.(mp4|mov|webm)$/.test(key) || !uploadId || !Number.isInteger(partNumber) || partNumber < 1 || partNumber > MAX_PARTS || !req.body) return jsonError("Parça bilgileri geçersiz.");
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > 128 * 1024 * 1024) return jsonError("Parça boyutu geçersiz.", 413);
  if (partNumber === 1 && !sniffVideo(bytes.subarray(0, 64))) return jsonError("Dosya geçerli MP4, MOV veya WEBM değil.", 415);
  const upload = bucket().resumeMultipartUpload(key, uploadId);
  const part = await upload.uploadPart(partNumber, bytes);
  return Response.json(part, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(req: Request) {
  await requireAdmin();
  if (!uploadsEnabled()) return jsonError("Video depolama etkin değil.", 503);
  const url = new URL(req.url);
  const key = url.searchParams.get("key") ?? "";
  const uploadId = url.searchParams.get("uploadId") ?? "";
  if (!/^[a-f0-9]{32}\.(mp4|mov|webm)$/.test(key) || !uploadId) return jsonError("Yükleme bilgileri geçersiz.");
  await bucket().resumeMultipartUpload(key, uploadId).abort();
  return new Response(null, { status: 204 });
}
