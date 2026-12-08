import { COVER_NAME_RE } from "@/lib/media";
import { getUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Kapak fotoğrafları herkese açık adreslerdir (yalnızca aktif mavi tikli üyelerin anonim olmayan profil sayfalarında kullanılır). Ad rastgele ve her yüklemede değişir.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!COVER_NAME_RE.test(name)) return new Response("Bulunamadı", { status: 404 });
  const obj = await getUpload(`covers/${name}`);
  if (!obj) return new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  return new Response(obj.body as ReadableStream, {
    headers: {
      "Content-Type": TYPES[name.split(".")[1]],
      "Content-Length": String(obj.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Robots-Tag": "noindex",
    },
  });
}
