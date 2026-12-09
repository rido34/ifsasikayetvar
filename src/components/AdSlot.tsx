import Link from "next/link";
import { db } from "@/lib/db";
import AdTracker from "@/components/AdTracker";

type AdSlotName = "home-top" | "home-middle" | "home-bottom" | "home-footer" | "global-top" | "global-bottom" | "packages-top" | "packages-bottom" | "contact-top" | "contact-bottom" | "help-top" | "help-bottom" | "legal-top" | "legal-bottom";

export default async function AdSlot({ slot }: { slot: AdSlotName }) {
  const setting = await db.setting.findUnique({ where: { key: `ad:${slot}` } });
  let ad: { title?: string; imageUrl?: string; videoUrl?: string; targetUrl?: string; mediaType?: string; enabled?: boolean; frameColor?: string; frameStyle?: string; animation?: string; startAt?: string | null; endAt?: string | null } = {};
  try { ad = JSON.parse(setting?.value || "{}"); } catch {}
  const mediaUrl = ad.mediaType === "video" ? ad.videoUrl : ad.imageUrl;
  const now = Date.now();
  const inSchedule = (!ad.startAt || Date.parse(ad.startAt) <= now) && (!ad.endAt || Date.parse(ad.endAt) >= now);
  const active = Boolean(ad.enabled && inSchedule && mediaUrl && ad.targetUrl);
  const color = ["gold","red","blue","violet","teal"].includes(ad.frameColor || "") ? ad.frameColor : "gold";
  const style = ["glow","solid","double"].includes(ad.frameStyle || "") ? ad.frameStyle : "glow";
  const animation = ["soft","shine","pulse","none"].includes(ad.animation || "") ? ad.animation : "soft";

  return (
    <aside className={`ad-slot-frame ad-slot-frame--${slot} ad-frame-color--${color} ad-frame-style--${style} ad-frame-motion--${animation} mx-auto my-5 w-full max-w-7xl px-1 sm:my-7 sm:px-4`} aria-label="Sponsorlu reklam alanı">
      <div className="ad-slot-card overflow-hidden rounded-[calc(1rem-2px)] bg-white p-2 sm:p-3">
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <p className="text-[10px] font-black uppercase tracking-[.18em] text-slate-500 sm:text-xs">Reklam · Sponsorlu</p>
          <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-800 sm:text-[10px]">TANITIM ALANI</span>
        </div>
        {active ? (
          <AdTracker slot={slot}>
            {ad.mediaType === "video" ? (
              <div className="space-y-2">
                <video src={ad.videoUrl} title={ad.title || "Sponsorlu video reklam"} className="ad-slot-image w-full rounded-xl object-contain" controls muted playsInline preload="metadata" />
                <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="inline-flex rounded-full bg-slate-900 px-4 py-2 text-xs font-extrabold text-white">Reklamı incele ↗</a>
              </div>
            ) : (
              <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="ad-slot-link block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} className="ad-slot-image w-full rounded-xl object-contain" loading="lazy" />
              </a>
            )}
          </AdTracker>
        ) : (
          <Link href="/reklam-verin" className="ad-slot-placeholder flex flex-col items-center justify-center gap-2 rounded-xl px-4 text-center transition hover:brightness-[1.03]">
            <span className="text-2xl sm:text-3xl" aria-hidden>✦</span>
            <strong className="text-sm font-black tracking-wide sm:text-lg">MARKANIZI BURADA TANITIN</strong>
            <span className="max-w-xl text-[11px] leading-relaxed text-slate-600 sm:text-sm">Bu reklam alanı telefon, tablet ve masaüstünde görüntülenir. Reklam vermek için tıklayın.</span>
            <span className="rounded-full bg-slate-900 px-4 py-2 text-[10px] font-extrabold text-white sm:text-xs">REKLAM VERİN →</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
