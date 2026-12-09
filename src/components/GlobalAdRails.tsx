import { db } from "@/lib/db";

type Ad = { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean };
export default async function GlobalAdRails() {
  const keys = ["ad:global-top", "ad:global-left", "ad:global-right"];
  const rows = await db.setting.findMany({ where: { key: { in: keys } } });
  const ads = new Map(rows.map((row) => [row.key, row.value]));
  let top: Ad = {};
  try { top = JSON.parse(ads.get("ad:global-top") || "{}"); } catch {}
  return (
    <>
      {top.enabled && top.imageUrl && top.targetUrl && (
        <aside className="global-top-ad ad-slot-frame" aria-label="Sponsorlu reklam">
          <div className="global-top-ad-inner">
            <span className="global-top-ad-label">Reklam · Sponsorlu</span>
            <a href={top.targetUrl} target="_blank" rel="sponsored noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={top.imageUrl} alt={top.title || "Sponsorlu reklam"} loading="lazy" />
            </a>
            <a className="global-top-ad-cta" href="/reklam-verin">REKLAM VERMEK İÇİN TIKLAYIN</a>
          </div>
        </aside>
      )}
      {(["global-left", "global-right"] as const).map((slot) => {
        let ad: Ad = {};
        try { ad = JSON.parse(ads.get(`ad:${slot}`) || "{}"); } catch {}
        if (!ad.enabled || !ad.imageUrl || !ad.targetUrl) return null;
        return (
          <aside key={slot} className={`global-ad-rail global-ad-rail-${slot === "global-left" ? "left" : "right"}`} aria-label={slot === "global-left" ? "Sol sponsorlu reklam" : "Sağ sponsorlu reklam"}>
            <span className="global-ad-rail-label">Reklam · Sponsorlu</span>
            <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" aria-label={ad.title || "Sponsorlu reklam"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} loading="lazy" />
            </a>
            <a className="global-ad-rail-cta" href="/reklam-verin">Reklam verin</a>
          </aside>
        );
      })}
    </>
  );
}
