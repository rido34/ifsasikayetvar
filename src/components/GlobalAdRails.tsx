import Link from "next/link";
import { db } from "@/lib/db";

export default async function GlobalAdRails() {
  const rows = await db.setting.findMany({ where: { key: { in: ["ad:global-left", "ad:global-right"] } } });
  const ads = new Map(rows.map((row) => [row.key, row.value]));
  return (
    <div className="global-ad-rails" aria-label="Site geneli reklam alanları">
      {(["global-left", "global-right"] as const).map((slot) => {
        let ad: { title?: string; imageUrl?: string; videoUrl?: string; targetUrl?: string; mediaType?: string; enabled?: boolean } = {};
        try { ad = JSON.parse(ads.get(`ad:${slot}`) || "{}"); } catch {}
        const mediaUrl = ad.mediaType === "video" ? ad.videoUrl : ad.imageUrl;
        const active = Boolean(ad.enabled && mediaUrl && ad.targetUrl);
        return (
          <aside key={slot} className={`global-ad-rail global-ad-rail-${slot === "global-left" ? "left" : "right"}`} aria-label={slot === "global-left" ? "Sol sponsorlu reklam alanı" : "Sağ sponsorlu reklam alanı"}>
            <span className="global-ad-rail-label">{slot === "global-left" ? "SOL REKLAM" : "SAĞ REKLAM"} · SPONSORLU</span>
            {active ? (
              <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" aria-label={ad.title || "Sponsorlu reklam"}>
                {ad.mediaType === "video" ? <video src={ad.videoUrl} title={ad.title || "Sponsorlu video reklam"} controls muted playsInline preload="metadata" /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} loading="lazy" />}
              </a>
            ) : (
              <Link href="/reklam-verin" className="global-ad-placeholder">
                <span aria-hidden>✦</span><strong>MARKANIZI<br/>TANITIN</strong><small>REKLAM VERİN</small>
              </Link>
            )}
          </aside>
        );
      })}
    </div>
  );
}
