import { getUpload } from "@/lib/storage";
import { UPLOAD_NAME_RE } from "@/lib/media";

export const dynamic = "force-dynamic";

// Yalnızca yayın kataloğundaki lisanslı filmler için sabit R2 anahtarları.
const FILM_OBJECTS = new Set([
  "big-buck-bunny.webm",
  "sintel.webm",
  "tears-of-steel.mov",
  "elephants-dream.mov",
  "spring.webm",
]);

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const isFilm = FILM_OBJECTS.has(name);
  if ((!isFilm && !UPLOAD_NAME_RE.test(name)) || !["mp4", "mov", "webm"].includes(name.slice(name.lastIndexOf(".") + 1))) {
    return new Response("Bulunamadı", { status: 404 });
  }
  const objectKey = isFilm ? `ifsa-tv/films/${name}` : name;
  const object = await getUpload(objectKey);
  if (!object) return new Response("Bulunamadı", { status: 404 });
  const extension = name.slice(name.lastIndexOf(".") + 1);
  const type = extension === "webm" ? "video/webm" : extension === "mov" ? "video/quicktime" : "video/mp4";
  const headers = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400, s-maxage=604800",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline",
  };
  const range = req.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${object.size}` } });
    const start = match[1] ? Number(match[1]) : Math.max(0, object.size - Number(match[2]));
    const end = match[2] && match[1] ? Math.min(Number(match[2]), object.size - 1) : object.size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= object.size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${object.size}` } });
    const length = end - start + 1;
    const part = await getUpload(objectKey, { offset: start, length });
    if (!part) return new Response("Bulunamadı", { status: 404 });
    return new Response(part.body as ReadableStream, { status: 206, headers: { ...headers, "Content-Length": String(length), "Content-Range": `bytes ${start}-${end}/${object.size}` } });
  }
  return new Response(object.body as ReadableStream, { headers: { ...headers, "Content-Length": String(object.size) } });
}
