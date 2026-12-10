import Link from "next/link";
import { db } from "@/lib/db";
import AdTracker from "@/components/AdTracker";
import { normalizeAdMediaUrl } from "@/lib/ad-media";

type Campaign = {
  id: string; slot: string; title?: string; bodyText?: string; imageUrl?: string; videoUrl?: string;
  targetUrl?: string; mediaType?: string; priority?: number; startAt?: string | null;
  endAt?: string | null; enabled?: boolean;
};

export default async function GlobalAdRails() {
  const [rows, campaignSetting] = await Promise.all([
    db.setting.findMany({ where: { key: { in: ["ad:global-left", "ad:global-right"] } } }),
    db.setting.findUnique({ where: { key: "ad:campaigns" } }),
  ]);
  const ads = new Map(rows.map((row) => [row.key, row.value]));
  let campaigns: Campaign[] = [];
  try {
    const parsed: unknown = JSON.parse(campaignSetting?.value || "[]");
    if (Array.isArray(parsed)) campaigns = parsed as Campaign[];
  } catch { campaigns = []; }

  const now = Date.now();
  return (
    <div className="global-ad-rails" aria-label="Site geneli reklam alanları">
      {(["global-left", "global-right"] as const).map((slot) => {
        let ad: Campaign = { id: slot, slot };
        try { ad = { ...ad, ...JSON.parse(ads.get(`ad:${slot}`) || "{}") }; } catch {}
        const eligible = campaigns.filter((item) =>
          item.slot === slot && item.enabled &&
          (!item.startAt || Date.parse(item.startAt) <= now) &&
          (!item.endAt || Date.parse(item.endAt) >= now)
        ).sort((a, b) => (b.priority || 0) - (a.priority || 0));
        if (eligible.length) {
          const priority = eligible[0].priority || 0;
          const highest = eligible.filter((item) => (item.priority || 0) === priority);
          const selected = highest[Math.floor(now / 60000) % highest.length];
          ad = { ...ad, ...selected };
        }
        const imageUrl = normalizeAdMediaUrl(ad.imageUrl);
        const videoUrl = normalizeAdMediaUrl(ad.videoUrl);
        const mediaUrl = ad.mediaType === "video" ? videoUrl : imageUrl;
        const hasCreative = ad.mediaType === "text" ? Boolean(ad.title || ad.bodyText) : Boolean(mediaUrl);
        const active = Boolean(ad.enabled &&
          (!ad.startAt || Date.parse(ad.startAt) <= now) &&
          (!ad.endAt || Date.parse(ad.endAt) >= now) && hasCreative && ad.targetUrl);
        return (
          <aside key={slot} className={`global-ad-rail global-ad-rail-${slot === "global-left" ? "left" : "right"}`} aria-label={slot === "global-left" ? "Sol sponsorlu reklam alanı" : "Sağ sponsorlu reklam alanı"}>
            <span className="global-ad-rail-label">{slot === "global-left" ? "SOL REKLAM" : "SAĞ REKLAM"} · SPONSORLU</span>
            {active ? (
              <AdTracker slot={slot}>
                {ad.mediaType === "text" ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl bg-slate-950 p-3 text-center text-white">
                    <strong className="text-base font-black">{ad.title}</strong>
                    {ad.bodyText && <p className="text-xs leading-relaxed text-slate-200">{ad.bodyText}</p>}
                    <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="rounded-full bg-rose-700 px-3 py-2 text-xs font-extrabold text-white">İncele ↗</a>
                  </div>
                ) : ad.mediaType === "video" ? (
                  <div className="flex h-full flex-col gap-1">
                    <video src={videoUrl} title={ad.title || "Sponsorlu video reklam"} controls muted playsInline preload="metadata" />
                    <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="rounded-lg bg-slate-900 px-2 py-1 text-center text-[10px] font-bold text-white">İncele ↗</a>
                  </div>
                ) : (
                  <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" aria-label={ad.title || "Sponsorlu reklam"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl} alt={ad.title || "Sponsorlu reklam"} loading="lazy" />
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
