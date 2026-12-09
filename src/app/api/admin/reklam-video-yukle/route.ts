import { requireAdmin } from "@/lib/session";
import { randomName, sniffVideo } from "@/lib/media";
import { putUpload, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";
const MAX_AD_VIDEO_BYTES = 25 * 1024 * 1024;

export async function POST(req: Request) {
  await requireAdmin();
  if (!uploadsEnabled()) return Response.json({ error: "Video depolama şu anda etkin değil." }, { status: 503 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Video dosyası seçilmedi." }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_AD_VIDEO_BYTES) return Response.json({ error: "Video en fazla 25 MB olabilir." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffVideo(bytes.subarray(0, 64));
  if (!kind) return Response.json({ error: "Yalnızca geçerli MP4, MOV veya WEBM videoları yüklenebilir." }, { status: 415 });
  const name = randomName(kind.ext);
  await putUpload(name, bytes, kind.type);
  return Response.json({ url: `/api/reklam-video/${name}` }, { headers: { "Cache-Control": "no-store" } });
}
