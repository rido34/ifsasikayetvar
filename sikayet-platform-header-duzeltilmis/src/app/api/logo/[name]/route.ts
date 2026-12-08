import { LOGO_NAME_RE } from "@/lib/media";
import { getUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Firma logoları herkese açıktır. Dosya adı rastgele ve her yüklemede değişir; bu yüzden uzun süreli (immutable) önbellek güvenlidir.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!LOGO_NAME_RE.test(name)) return new Response("Bulunamadı", { status: 404 });
  const obj = await getUpload(`logos/${name}`);
  if (!obj) return new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  return new Response(obj.body as ReadableStream, {
    headers: {
      "Content-Type": TYPES[name.split(".")[1]],
      "Content-Length": String(obj.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
