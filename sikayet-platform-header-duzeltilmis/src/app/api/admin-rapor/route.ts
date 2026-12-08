import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sessionUserRaw } from "@/lib/rawdb";
import { sendDailyReport, type ReportEnv } from "@/lib/daily-report";

export const dynamic = "force-dynamic";

// Yalnızca ADMIN: raporu hemen gönderir (yalnızca ifsadolandiricisayfalar@gmail.com adresine). Çapraz site isteği (CSRF) reddedilir.
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return Response.json({ ok: false, error: "origin" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  const u = await sessionUserRaw(req);
  if (!u || u.role !== "ADMIN") return Response.json({ ok: false, error: "yetkisiz" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  const env = getCloudflareContext().env as unknown as ReportEnv;
  const r = await sendDailyReport(env, "admin");
  const wantsJson = new URL(req.url).searchParams.get("json") === "1" || (req.headers.get("accept") || "").includes("application/json");
  if (wantsJson) return Response.json(r, { status: r.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } });
  const to = new URL("/admin", req.url);
  to.searchParams.set("sekme", "rapor");
  to.searchParams.set(r.ok ? "mesaj" : "hata", r.ok ? "Rapor gönderildi." : `Rapor gönderilemedi: ${r.error ?? "bilinmeyen hata"}`);
  return new Response(null, { status: 303, headers: { Location: to.pathname + to.search, "Cache-Control": "no-store" } });
}
