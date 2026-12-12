import { getUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

const notFound = () =>
  new Response("Bulunamadı", {
    status: 404,
    headers: { "Cache-Control": "public, max-age=31536000, immutable" },
  });

const POSTER_NAME_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i;

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!POSTER_NAME_RE.test(name)) return notFound();

  const object = await getUpload(`film-posters/${name}`);
  if (!object) return notFound();

  const contentType = object.httpMetadata?.contentType;
  if (contentType !== "image/jpeg" && contentType !== "image/png" && contentType !== "image/webp") return notFound();

  return new Response(object.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(object.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
