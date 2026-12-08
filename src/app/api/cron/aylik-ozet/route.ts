import { env } from "@/lib/env";
import { hmacHex, safeEqual } from "@/lib/util";
import { sendMonthlySummaries } from "@/lib/firm-summary";

export const dynamic = "force-dynamic";
const CRON_KEY_LABEL = "cron:monthly-summary";

// Yalnızca worker'ın zamanlanmış görevi çağırır (başlık: SESSION_SECRET'tan türetilen HMAC). Günlük çalışır; ay başına firma başına tek özet.
export async function POST(req: Request) {
  const secret = env("SESSION_SECRET") || "";
  const given = req.headers.get("x-cron-key") || "";
  if (!secret || !given || !safeEqual(await hmacHex(secret, CRON_KEY_LABEL), given)) return new Response("Yetkisiz", { status: 401 });
  // Yalnızca ayın ilk 5 günü (TR): ay ortasında paket alan firmaya boş "geçen ay" özeti gitmesin.
  if (new Date(Date.now() + 3 * 3600000).getUTCDate() > 5) return Response.json({ skipped: "ayın ilk 5 günü dışında" });
  const r = await sendMonthlySummaries();
  return Response.json(r);
}
