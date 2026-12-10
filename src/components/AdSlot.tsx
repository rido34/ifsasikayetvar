import Link from "next/link";
import { db } from "@/lib/db";
import AdTracker from "@/components/AdTracker";
import { normalizeAdMediaUrl } from "@/lib/ad-media";

type AdSlotName = "home-top" | "home-middle" | "home-bottom" | "home-footer" | "global-top" | "global-bottom" | "packages-top" | "packages-bottom" | "contact-top" | "contact-bottom" | "help-top" | "help-bottom" | "legal-top" | "legal-bottom";

export default async function AdSlot({ slot }: { slot: AdSlotName }) {
  const [setting, campaignSetting] = await Promise.all([
    db.setting.findUnique({ where: { key: `ad:${slot}` } }),
    db.setting.findUnique({ where: { key: "ad:campaigns" } }),
  ]);
  let ad: { title?: string; bodyText?: string; buttonText?: string; fontFamily?: string; textAnimation?: string; background?: string; cornerRadius?: number; duration?: number; alignment?: string; fit?: string; desktopSize?: string; mobileSize?: string; imageUrl?: string; videoUrl?: string; targetUrl?: string; mediaType?: string; enabled?: boolean; frameColor?: string; frameStyle?: string; animation?: string; startAt?: string | null; endAt?: string | null } = {};
  try { ad = JSON.parse(setting?.value || "{}"); } catch {}
  ad.imageUrl = normalizeAdMediaUrl(ad.imageUrl);
  ad.videoUrl = normalizeAdMediaUrl(ad.videoUrl);
  type Campaign = { id:string; slot:string; title?:string; bodyText?:string; imageUrl?:string; videoUrl?:string; targetUrl?:string; mediaType?:string; priority?:number; startAt?:string|null; endAt?:string|null; enabled?:boolean };
  let campaigns:Campaign[]=[];
  try { const parsed=JSON.parse(campaignSetting?.value || "[]"); if(Array.isArray(parsed)) campaigns=parsed; } catch {}
  const nowForCampaign=Date.now();
  const eligible=campaigns.filter(item=>item.slot===slot && item.enabled && (!item.startAt || Date.parse(item.startAt)<=nowForCampaign) && (!item.endAt || Date.parse(item.endAt)>=nowForCampaign)).sort((a,b)=>(b.priority||0)-(a.priority||0));
  if(eligible.length){ const topPriority=eligible[0].priority||0; const top=eligible.filter(item=>(item.priority||0)===topPriority); const selected=top[Math.floor(Date.now()/60000)%top.length]; ad={...ad,...selected}; }
  const mediaUrl = ad.mediaType === "video" ? ad.videoUrl : ad.imageUrl;
  const hasCreative = ad.mediaType === "text" ? Boolean(ad.title || ad.bodyText) : Boolean(mediaUrl);
  const now = Date.now();
  const inSchedule = (!ad.startAt || Date.parse(ad.startAt) <= now) && (!ad.endAt || Date.parse(ad.endAt) >= now);
  const active = Boolean(ad.enabled && inSchedule && hasCreative && ad.targetUrl);
  const color = ["gold","red","blue","violet","teal"].includes(ad.frameColor || "") ? ad.frameColor : "gold";
  const style = ["glow","solid","double"].includes(ad.frameStyle || "") ? ad.frameStyle : "glow";
  const animation = ["soft","shine","pulse","none"].includes(ad.animation || "") ? ad.animation : "soft";
  const background = ({dark:"bg-slate-950 text-white",light:"bg-white text-slate-900",red:"bg-red-950 text-white",gold:"bg-amber-100 text-slate-950",transparent:"bg-transparent text-slate-900"} as Record<string,string>)[ad.background || "dark"] || "bg-slate-950 text-white";
  const font = ({system:"font-sans",sans:"font-sans",serif:"font-serif",mono:"font-mono"} as Record<string,string>)[ad.fontFamily || "system"] || "font-sans";
  const align = ({left:"text-left",center:"text-center",right:"text-right"} as Record<string,string>)[ad.alignment || "center"] || "text-center";
  const radius = [8,12,16,24].includes(Number(ad.cornerRadius)) ? Number(ad.cornerRadius) : 16;
  const fit = ad.fit === "cover" ? "object-cover" : "object-contain";
  const textMotion = ({fade:"ad-text-fade",slide:"ad-text-slide",type:"ad-text-type",none:""} as Record<string,string>)[ad.textAnimation || "none"] || "";

  return (
    <aside className={`ad-slot-frame ad-slot-frame--${slot} ${slot.startsWith("home-") ? "ad-slot-frame--home" : "ad-slot-frame--compact"} ad-frame-color--${color} ad-frame-style--${style} ad-frame-motion--${animation} mx-auto my-5 w-full max-w-7xl px-1 sm:my-7 sm:px-4`} aria-label="Sponsorlu reklam alanı">
      <div className={`ad-slot-card overflow-hidden p-2 sm:p-3 ${background} ${font} ${align}`} style={{ borderRadius: radius }}>
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <p className="text-[10px] font-black uppercase tracking-[.18em] text-slate-500 sm:text-xs">Reklam · Sponsorlu</p>
          <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-800 sm:text-[10px]">TANITIM ALANI</span>
        </div>
        {active ? (
          <AdTracker slot={slot}>
            {ad.mediaType === "text" ? (
              <div className={`space-y-3 p-5 ${textMotion}`}><strong className="block text-xl font-black">{ad.title}</strong>{ad.bodyText && <p className="text-sm leading-relaxed">{ad.bodyText}</p>}<a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="inline-flex rounded-full bg-rose-700 px-4 py-2 text-xs font-extrabold text-white">{ad.buttonText || "İncele"} ↗</a></div>
            ) : ad.mediaType === "video" ? (
              <div className="space-y-2">
                <video src={ad.videoUrl} title={ad.title || "Sponsorlu video reklam"} className={`ad-slot-image w-full rounded-xl ${fit}`} controls muted playsInline preload="metadata" />
                <div className={`space-y-2 px-2 py-3 ${textMotion}`}><strong className="block text-base font-black">{ad.title}</strong>{ad.bodyText && <p className="text-sm leading-relaxed">{ad.bodyText}</p>}<a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="inline-flex rounded-full bg-rose-700 px-4 py-2 text-xs font-extrabold text-white">{ad.buttonText || "İncele"} ↗</a></div>
              </div>
            ) : (
              <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="ad-slot-link block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} className={`ad-slot-image w-full rounded-xl ${fit}`} loading="lazy" />
                {(ad.title || ad.bodyText) && <div className={`space-y-2 px-2 py-3 ${textMotion}`}><strong className="block text-base font-black">{ad.title}</strong>{ad.bodyText && <p className="text-sm leading-relaxed">{ad.bodyText}</p>}<span className="inline-flex rounded-full bg-rose-700 px-4 py-2 text-xs font-extrabold text-white">{ad.buttonText || "İncele"} ↗</span></div>}
              </a>
            )}
          </AdTracker>
        ) : (
          <Link href="/reklam-verin" className="ad-slot-placeholder ad-placeholder-neon flex flex-col items-center justify-center gap-2 rounded-xl px-4 text-center transition hover:brightness-[1.08]">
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
