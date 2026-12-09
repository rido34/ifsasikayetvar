import { getUpload } from "@/lib/storage";
import { UPLOAD_NAME_RE } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME_RE.test(name) || !/\.(mp4|mov|webm)$/.test(name)) return new Response("Bulunamadı", { status: 404 });
  const totalObj = await getUpload(name);
  if (!totalObj) return new Response("Bulunamadı", { status: 404 });
  const total = totalObj.size;
  const rangeHeader = req.headers.get("range");
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    const start = match[1] ? Number(match[1]) : Math.max(0, total - Number(match[2]));
    const end = match[2] && match[1] ? Math.min(Number(match[2]), total - 1) : total - 1;
    if (start >= total || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    const length = end - start + 1;
    const part = await getUpload(name, { offset: start, length });
    if (!part) return new Response("Bulunamadı", { status: 404 });
    return new Response(part.body as ReadableStream, { status: 206, headers: { "Content-Type": name.endsWith(".webm") ? "video/webm" : name.endsWith(".mov") ? "video/quicktime" : "video/mp4", "Content-Length": String(length), "Content-Range": `bytes ${start}-${end}/${total}`, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" } });
  }
  return new Response(totalObj.body as ReadableStream, { headers: { "Content-Type": name.endsWith(".webm") ? "video/webm" : name.endsWith(".mov") ? "video/quicktime" : "video/mp4", "Content-Length": String(total), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" } });
}
