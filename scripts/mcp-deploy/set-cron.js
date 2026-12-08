// Günlük rapor cron'u: her gün 06:00 UTC = 09:00 İstanbul. Cloudflare bağlayıcısının `execute` aracına verin.
async () => {
  const r = await cloudflare.request({ method: "PUT", path: `/accounts/${accountId}/workers/scripts/sikayethatti/schedules`, body: [{ cron: "0 6 * * *" }] });
  return r.result;
}
