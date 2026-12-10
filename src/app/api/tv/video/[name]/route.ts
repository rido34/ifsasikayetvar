import { getUpload } from "@/lib/storage";
import { UPLOAD_NAME_RE } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const extension = name.slice(name.lastIndexOf(".") + 1);
  if (!UPLOAD_NAME_RE.test(name) || !["mp4", "mov", "webm"].includes(extension)) return new Response("Bulunamadı", { status: 404 });
  const object = await getUpload(name);
  if (!object) return new Response("Bulunamadı", { status: 404 });
  const type = extension === "webm" ? "video/webm" : extension === "mov" ? "video/quicktime" : "video/mp4";
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" };
  const range = req.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${object.size}` } });
    const start = match[1] ? Number(match[1]) : Math.max(0, object.size - Number(match[2]));
    const end = match[2] && match[1] ? Math.min(Number(match[2]), object.size - 1) : object.size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= object.size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${object.size}` } });
    const length = end - start + 1;
    const part = await getUpload(name, { offset: start, length });
    if (!part) return new Response("Bulunamadı", { status: 404 });
    return new Response(part.body as ReadableStream, { status: 206, headers: { ...headers, "Content-Length": String(length), "Content-Range": `bytes ${start}-${end}/${object.size}` } });
  }
  return new Response(object.body as ReadableStream, { headers: { ...headers, "Content-Length": String(object.size) } });
}
