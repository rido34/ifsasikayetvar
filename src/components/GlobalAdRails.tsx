import { db } from "@/lib/db";

export default async function GlobalAdRails() {
  const rows = await db.setting.findMany({ where: { key: { in: ["ad:global-left", "ad:global-right"] } } });
  const ads = new Map(rows.map((row) => [row.key, row.value]));
  return (
    <>
      {(["global-left", "global-right"] as const).map((slot) => {
        let ad: { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean } = {};
        try { ad = JSON.parse(ads.get(`ad:${slot}`) || "{}"); } catch {}
        if (!ad.enabled || !ad.imageUrl || !ad.targetUrl) return null;
        return (
          <aside key={slot} className={`global-ad-rail global-ad-rail-${slot === "global-left" ? "left" : "right"}`} aria-label={slot === "global-left" ? "Sol sponsorlu reklam" : "Sağ sponsorlu reklam"}>
            <span className="global-ad-rail-label">Reklam · Sponsorlu</span>
            <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" aria-label={ad.title || "Sponsorlu reklam"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} loading="lazy" />
            </a>
          </aside>
        );
      })}
    </>
  );
}
