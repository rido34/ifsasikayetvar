import { requireAdmin } from "@/lib/session";
import { db } from "@/lib/db";
import { deleteUpload } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> | { id: string } };

export async function PATCH(req: Request, context: Context) {
  await requireAdmin();
  const { id } = await context.params;
  let body: { action?: string };
  try { body = await req.json() as { action?: string }; }
  catch { return Response.json({ error: "Geçersiz istek." }, { status: 400 }); }

  if (body.action !== "hide" && body.action !== "publish") {
    return Response.json({ error: "Geçersiz işlem." }, { status: 400 });
  }
  const video = await db.tvVideo.findUnique({ where: { id } });
  if (!video) return Response.json({ error: "Video bulunamadı." }, { status: 404 });

  const updated = await db.tvVideo.update({
    where: { id },
    data: { status: body.action === "hide" ? "HIDDEN" : "PUBLISHED" },
  });
  return Response.json({ ok: true, status: updated.status }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function DELETE(_req: Request, context: Context) {
  await requireAdmin();
  const { id } = await context.params;
  const video = await db.tvVideo.findUnique({ where: { id } });
  if (!video) return Response.json({ error: "Video bulunamadı." }, { status: 404 });

  await db.tvVideo.delete({ where: { id } });
  let storageWarning: string | undefined;
  try { await deleteUpload(video.storageKey); }
  catch { storageWarning = "Video kaydı silindi ancak depolama dosyası temizlenemedi."; }

  return Response.json({ ok: true, storageWarning }, {
    headers: { "Cache-Control": "no-store" },
  });
}
