import { requireAdmin } from "@/lib/session";
import { randomName, sniffVideo, MAX_VIDEO_BYTES } from "@/lib/media";
import { putUpload, uploadsEnabled } from "@/lib/storage";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!uploadsEnabled()) return Response.json({ error: "Video depolama şu anda etkin değil." }, { status: 503 });
  let form: FormData;
  try { form = await req.formData(); } catch { return Response.json({ error: "Geçersiz form verisi." }, { status: 400 }); }
  const file = form.get("file");
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const category = String(form.get("category") ?? "PROGRAM");
  const allowedCategories = ["FILM", "BELGESEL", "PROGRAM", "KISA_VIDEO", "HABER"];
  if (!allowedCategories.includes(category)) return Response.json({ error: "Geçersiz içerik türü." }, { status: 400 });
  if (!(file instanceof File)) return Response.json({ error: "Video dosyası seçilmedi." }, { status: 400 });
  if (!title || title.length > 120) return Response.json({ error: "Başlık 1–120 karakter olmalı." }, { status: 400 });
  if (description.length > 3000) return Response.json({ error: "Açıklama en fazla 3000 karakter olabilir." }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) return Response.json({ error: "Video en fazla 50 MB olabilir." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffVideo(bytes.subarray(0, 64));
  if (!kind) return Response.json({ error: "Yalnızca geçerli MP4, MOV veya WEBM videoları yüklenebilir." }, { status: 415 });
  const storageKey = randomName(kind.ext);
  await putUpload(storageKey, bytes, kind.type);
  try {
    const video = await db.tvVideo.create({ data: { title, description, category, storageKey, contentType: kind.type, status: "PUBLISHED", createdById: admin.id } });
    return Response.json({ ok: true, video: { id: video.id, title: video.title, publishedAt: video.publishedAt, url: `/api/tv/video/${storageKey}` } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const { deleteUpload } = await import("@/lib/storage");
    await deleteUpload(storageKey).catch(() => {});
    throw error;
  }
}
