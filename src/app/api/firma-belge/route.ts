import { deleteClaimDocRow, insertClaimDoc, pendingClaimDocCount, rateLimitRaw, sessionUserRaw, staleClaimDocs, takeOwnPendingClaimDoc } from "@/lib/rawdb";
import { verificationRequired } from "@/lib/access";
import { LIMITS } from "@/lib/ratelimit";
import { sanitizeImage } from "@/lib/image";
import { MAX_CLAIM_DOCS, MAX_CLAIM_DOC_BYTES, isPdf, randomName, readBodyLimited } from "@/lib/media";
import { deleteUpload, putUpload, uploadsEnabled } from "@/lib/storage";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Firma sahiplenme belgesi (imza sirküleri, vergi levhası, yetki yazısı…): PDF/JPG/PNG/WEBP, en çok 5 MB, başvuru başına 3 adet.
// Dosya GİZLİ saklanır (R2 "claims/…"); herkese açık bir adresi yoktur, yalnızca yönetici /api/admin-belge/<id> ile görür.
// Gövde ham dosyadır; özgün ad `x-file-name` başlığında (encodeURIComponent) gelir.
export async function POST(req: Request) {
  if (!uploadsEnabled()) return json({ error: "Dosya yükleme şu an kapalı." }, 404);
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Belge yüklemek için giriş yapmalısınız." }, 401);
  if (!user.emailVerified && verificationRequired()) return json({ error: "Önce e-posta adresinizi doğrulamalısınız." }, 403);
  const len = Number(req.headers.get("content-length"));
  if (!Number.isFinite(len) || len <= 0) return json({ error: "Dosya boyutu belirsiz." }, 411);
  if (len > MAX_CLAIM_DOC_BYTES) return json({ error: "Belge en fazla 5 MB olabilir." }, 413);
  const lim = LIMITS.claimDoc;
  const limited = await rateLimitRaw(lim.label, `claimdoc:u:${user.id}`, lim.limit, lim.windowSec);
  if (limited) return json({ error: limited }, 429);

  for (const n of await staleClaimDocs(user.id, 86400_000)) { await deleteUpload(`claims/${n}`).catch(() => {}); await deleteClaimDocRow(n).catch(() => {}); }
  if ((await pendingClaimDocCount(user.id)) >= MAX_CLAIM_DOCS) return json({ error: `En fazla ${MAX_CLAIM_DOCS} belge eklenebilir.` }, 400);

  const body = await readBodyLimited(req, MAX_CLAIM_DOC_BYTES);
  if (!body) return json({ error: "Belge en fazla 5 MB olabilir." }, 413);
  let bytes = body, type: string, ext: string;
  if (isPdf(body)) { type = "application/pdf"; ext = ".pdf"; }
  else {
    const clean = sanitizeImage(body);
    if (!clean) return json({ error: "Belge PDF, JPG, PNG veya WEBP olmalı." }, 415);
    bytes = clean.bytes; type = clean.type; ext = clean.ext;
  }
  let original = "belge" + ext;
  try { original = decodeURIComponent(req.headers.get("x-file-name") || "").replace(/[\u0000-\u001f<>"\\/]/g, "").slice(0, 120) || original; } catch {}
  const name = randomName(ext);
  await putUpload(`claims/${name}`, bytes, type);
  const id = await insertClaimDoc({ name, originalName: original, contentType: type, size: bytes.length, userId: user.id });
  return json({ id, originalName: original, size: bytes.length, contentType: type });
}

// Henüz başvuruya bağlanmamış kendi belgesini kaldır.
export async function DELETE(req: Request) {
  const user = await sessionUserRaw(req);
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!user || !/^[a-z0-9]{10,60}$/i.test(id)) return json({ error: "Geçersiz istek." }, 400);
  const name = await takeOwnPendingClaimDoc(user.id, id);
  if (name) await deleteUpload(`claims/${name}`).catch(() => {});
  return json({ ok: true });
}
