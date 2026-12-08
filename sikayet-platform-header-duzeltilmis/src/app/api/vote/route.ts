import { verificationRequired } from "@/lib/access";
import { LIMITS } from "@/lib/ratelimit";
import { castVote, rateLimitRaw, sessionUserRaw, votableTarget, type VoteTarget } from "@/lib/rawdb";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// Beğen / beğenme (Prisma'sız, hızlı yol). Gövde: { type: "COMPLAINT" | "COMMENT", id, value: 1 | -1 }.
export async function POST(req: Request) {
  const user = await sessionUserRaw(req);
  if (!user) return json({ error: "Oy vermek için giriş yapmalısınız." }, 401);
  if (!user.emailVerified && verificationRequired()) return json({ error: "Önce e-posta adresinizi doğrulamalısınız." }, 403);
  let b: { type?: unknown; id?: unknown; value?: unknown };
  try { b = await req.json(); } catch { return json({ error: "Geçersiz istek." }, 400); }
  const type = b.type === "COMPLAINT" || b.type === "COMMENT" ? (b.type as VoteTarget) : null;
  const id = typeof b.id === "string" && b.id.length > 0 && b.id.length <= 64 ? b.id : null;
  const value = b.value === 1 ? 1 : b.value === -1 ? -1 : null;
  if (!type || !id || !value) return json({ error: "Geçersiz istek." }, 400);
  const lim = LIMITS.vote;
  const limited = await rateLimitRaw(lim.label, `vote:u:${user.id}`, lim.limit, lim.windowSec);
  if (limited) return json({ error: limited }, 429);
  if (!(await votableTarget(type, id))) return json({ error: "Bu içeriğe oy verilemez." }, 404);
  return json(await castVote(user.id, type, id, value));
}
