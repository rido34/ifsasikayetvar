import Link from "next/link";
import { db } from "@/lib/db";
import AdTracker from "@/components/AdTracker";

export default async function GlobalAdRails() {
  const rows = await db.setting.findMany({ where: { key: { in: ["ad:global-left", "ad:global-right"] } } });
  const ads = new Map(rows.map((row) => [row.key, row.value]));
  return (
    <div className="global-ad-rails" aria-label="Site geneli reklam alanları">
      {(["global-left", "global-right"] as const).map((slot) => {
        let ad: { title?: string; imageUrl?: string; videoUrl?: string; targetUrl?: string; mediaType?: string; enabled?: boolean; startAt?: string | null; endAt?: string | null } = {};
        try { ad = JSON.parse(ads.get(`ad:${slot}`) || "{}"); } catch {}
        const mediaUrl = ad.mediaType === "video" ? ad.videoUrl : ad.imageUrl;
        const now = Date.now();
        const active = Boolean(ad.enabled && (!ad.startAt || Date.parse(ad.startAt) <= now) && (!ad.endAt || Date.parse(ad.endAt) >= now) && mediaUrl && ad.targetUrl);
        return (
          <aside key={slot} className={`global-ad-rail global-ad-rail-${slot === "global-left" ? "left" : "right"}`} aria-label={slot === "global-left" ? "Sol sponsorlu reklam alanı" : "Sağ sponsorlu reklam alanı"}>
            <span className="global-ad-rail-label">{slot === "global-left" ? "SOL REKLAM" : "SAĞ REKLAM"} · SPONSORLU</span>
            {active ? (
              <AdTracker slot={slot}>
                {ad.mediaType === "video" ? (
                  <div className="flex h-full flex-col gap-1">
                    <video src={ad.videoUrl} title={ad.title || "Sponsorlu video reklam"} controls muted playsInline preload="metadata" />
                    <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="rounded-lg bg-slate-900 px-2 py-1 text-center text-[10px] font-bold text-white">İncele ↗</a>
                  </div>
                ) : (
                  <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" aria-label={ad.title || "Sponsorlu reklam"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} loading="lazy" />
                  </a>
                )}
              </AdTracker>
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
