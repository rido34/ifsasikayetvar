import { attachmentInfo, deleteAttachmentRow, guestUploadOwnerId, sessionUserRaw } from "@/lib/rawdb";
import { UPLOAD_NAME_RE } from "@/lib/media";
import { deleteUpload, getUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

const notFound = () => new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "no-store" } });

// Yalnızca YAYINDAKİ (onaylı) şikayetlerin ekleri herkese açıktır. Bekleyen/reddedilen/sahipsiz ekleri yalnızca yönetici
// ve eki yükleyen kullanıcı görebilir. Video oynatma için Range (206) desteklenir.
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME_RE.test(name)) return notFound();
  const att = await attachmentInfo(name); // Prisma'sız (bkz. rawdb.ts): eşzamanlı medya istekleri
  if (!att) return notFound();
  const isPublic = att.status === "APPROVED";
  if (!isPublic) {
    const u = await sessionUserRaw(req);
    if (!u || (u.role !== "ADMIN" && u.id !== att.userId)) return notFound();
  }

  const total = att.size;
  let range: { offset: number; length: number } | undefined;
  const rh = req.headers.get("range");
  if (rh && total > 0) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(rh.trim());
    if (!m || (m[1] === "" && m[2] === "")) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    let start: number, end: number;
    if (m[1] === "") { const n = Number(m[2]); start = Math.max(0, total - n); end = total - 1; }
    else { start = Number(m[1]); end = m[2] === "" ? total - 1 : Math.min(Number(m[2]), total - 1); }
    if (start >= total || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    range = { offset: start, length: end - start + 1 };
  }

  const obj = await getUpload(name, range);
  if (!obj) return notFound();
  const headers: Record<string, string> = {
    "Content-Type": att.contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": isPublic ? "public, max-age=86400" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": "inline",
  };
  if (range) {
    headers["Content-Range"] = `bytes ${range.offset}-${range.offset + range.length - 1}/${total}`;
    headers["Content-Length"] = String(range.length);
    return new Response(obj.body as ReadableStream, { status: 206, headers });
  }
  headers["Content-Length"] = String(obj.size);
  return new Response(obj.body as ReadableStream, { status: 200, headers });
}

// Kullanıcı, henüz şikayete bağlanmamış kendi ekini kaldırabilir; yönetici her eki silebilir.
export async function DELETE(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME_RE.test(name)) return notFound();
  const u = await sessionUserRaw(req);
  const att = await attachmentInfo(name);
  if (!att) return notFound();
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const guestOwner = await guestUploadOwnerId(ip);
  const allowed = u?.role === "ADMIN" || (!!u && att.userId === u.id && att.status === null) || (!u && att.userId === guestOwner && att.status === null); // status null = henüz şikayete bağlı değil
  if (!allowed) return new Response("Yetkisiz", { status: 403 });
  await deleteUpload(name);
  await deleteAttachmentRow(name);
  return Response.json({ ok: true });
}
