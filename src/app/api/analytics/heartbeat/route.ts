import { currentUser } from "@/lib/session";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { sessionKey?: string; path?: string };
  try { body = await req.json() as { sessionKey?: string; path?: string }; }
  catch { return Response.json({ error: "Geçersiz istek." }, { status: 400 }); }
  const sessionKey = body.sessionKey || "";
  if (!/^[a-f0-9]{32,64}$/.test(sessionKey)) return Response.json({ error: "Geçersiz oturum." }, { status: 400 });
  const path = typeof body.path === "string" ? body.path.slice(0, 180) : "/";
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/api/") || path.startsWith("/admin")) return new Response(null, { status: 204 });
  const user = await currentUser();
  const { env } = getCloudflareContext();
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    'INSERT INTO "SessionActivity" ("sessionKey","userId","startedAt","lastSeenAt","activeSeconds","lastPath") VALUES (?1,?2,?3,?3,0,?4) ON CONFLICT("sessionKey") DO UPDATE SET "activeSeconds"="SessionActivity"."activeSeconds" + MIN(60, MAX(0, ?3 - "SessionActivity"."lastSeenAt")), "lastSeenAt"=?3, "lastPath"=?4, "userId"=COALESCE(?2,"SessionActivity"."userId")'
  ).bind(sessionKey, user?.id ?? null, now, path).run();
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
