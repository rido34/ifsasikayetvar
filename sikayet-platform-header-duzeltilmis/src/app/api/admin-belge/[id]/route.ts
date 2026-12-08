import { claimDocById, sessionUserRaw } from "@/lib/rawdb";
import { getUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";
const notFound = () => new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "no-store" } });

// Sahiplenme belgeleri GİZLİDİR: yalnızca oturumu açık YÖNETİCİ görebilir. Hiçbir önbellekte tutulmaz; PDF indirme olarak sunulur.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await sessionUserRaw(req);
  if (!u || u.role !== "ADMIN" || !/^[a-z0-9]{10,60}$/i.test(id)) return notFound();
  const doc = await claimDocById(id);
  if (!doc) return notFound();
  const obj = await getUpload(`claims/${doc.name}`);
  if (!obj) return notFound();
  const isPdf = doc.contentType === "application/pdf";
  const fname = encodeURIComponent(doc.originalName);
  return new Response(obj.body as ReadableStream, {
    headers: {
      "Content-Type": doc.contentType,
      "Content-Length": String(obj.size),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Robots-Tag": "noindex, nofollow",
      "Content-Disposition": `${isPdf ? "attachment" : "inline"}; filename*=UTF-8''${fname}`,
    },
  });
}
