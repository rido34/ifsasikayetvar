// OpenNext işleyicisini sarar: (1) sayfa isteklerinde ziyaret sayacı, (2) günlük rapor için `scheduled` (cron).
// wrangler.jsonc `main` bu dosyayı gösterir; OpenNext çıktısı .open-next/worker.js yine üretilir.
import openNext from "../.open-next/worker.js";
import { sendDailyReport } from "../src/lib/daily-report";
import { recordVisit, shouldCount } from "../src/lib/visits";
import { hmacHex } from "../src/lib/util";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "../.open-next/worker.js";

type WorkerEnv = CloudflareEnv & {
  REPORT_EMAIL?: { send(message: unknown): Promise<unknown> };
};

const worker = {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const res = await openNext.fetch(request, env, ctx);
    try {
      if (request.method === "GET") {
        const url = new URL(request.url);
        if (shouldCount(request, res, url)) ctx.waitUntil(recordVisit(env, request));
      }
    } catch {
      /* sayaç yanıtı etkilemez */
    }
    return res;
  },

  // Cron: "0 6 * * *" = her gün 06:00 UTC = 09:00 İstanbul.
  async scheduled(controller: ScheduledController, env: WorkerEnv, ctx: ExecutionContext): Promise<void> {
    void controller;
    ctx.waitUntil(sendDailyReport(env, "cron"));
    // Her gün resmî/kurumsal açık kaynak akışını yenile; sayfa ziyaretlerinde ayrıca 10 dk önbellekli güncelleme yapılır.
    ctx.waitUntil((async () => {
      try {
        const base = env.APP_URL || "https://ifsasikayetvar.com";
        const response = await openNext.fetch(new Request(`${base}/api/gundem`, { headers: { "x-source-refresh": "scheduled" } }), env, ctx);
        if (!response.ok) console.error("[cron] gündem kaynak yenileme başarısız", response.status);
      } catch (e) { console.error("[cron] gündem kaynak yenileme hatası", e); }
    })());
    // Firma paketleri: geçen ayın özeti (ay başına firma başına bir kez; uygulama içinde yinelenmez). Hata günlük raporu etkilemez.
    ctx.waitUntil(
      (async () => {
        try {
          if (!env.SESSION_SECRET) return;
          const key = await hmacHex(env.SESSION_SECRET, "cron:monthly-summary");
          const base = env.APP_URL || "https://ifsasikayetvar.com";
          await openNext.fetch(new Request(`${base}/api/cron/aylik-ozet`, { method: "POST", headers: { "x-cron-key": key } }), env, ctx);
        } catch (e) {
          console.error("[cron] aylık özet hatası", e);
        }
      })(),
    );
  },
};

export default worker;
