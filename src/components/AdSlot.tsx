import { db } from "@/lib/db";

type AdSlotName = "home-top" | "home-middle" | "home-bottom" | "home-footer" | "global-top" | "global-bottom" | "contact-top" | "contact-bottom" | "help-top" | "help-bottom" | "legal-top" | "legal-bottom" | "packages-top" | "packages-bottom";

export default async function AdSlot({ slot }: { slot: AdSlotName }) {
  const setting = await db.setting.findUnique({ where: { key: `ad:${slot}` } });
  let ad: { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean } = {};
  try { ad = JSON.parse(setting?.value || "{}"); } catch {}
  const active = !!(ad.enabled && ad.imageUrl && ad.targetUrl);
  const featured = slot === "home-top" || slot === "global-top";
  return (
    <aside className={`ad-slot-frame ${featured ? "ad-slot-frame-featured" : ""} mx-auto my-6 w-full max-w-7xl px-1 sm:my-8 sm:px-4`} aria-label="Sponsorlu reklam alanı" data-ad-slot={slot}>
      <div className="ad-slot-card overflow-hidden rounded-[calc(1rem-2px)] bg-white p-2 sm:p-3">
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <p className="text-[10px] font-black uppercase tracking-[.2em] text-slate-500">Reklam · Sponsorlu</p>
          <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-800">TANITIM ALANI</span>
        </div>
        {active ? (
          <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="ad-slot-link block" aria-label={ad.title || "Sponsorlu reklam"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} className="ad-slot-image w-full rounded-xl object-contain" loading="lazy" />
          </a>
        ) : (
          <a href="/reklam-verin" className="ad-slot-empty flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl px-4 py-6 text-center sm:min-h-44">
            <span className="text-2xl" aria-hidden="true">✦</span>
            <strong className="text-base font-black sm:text-xl">Markanızı burada tanıtın</strong>
            <span className="text-xs font-medium sm:text-sm">Bu reklam alanı masaüstü ve mobil ziyaretçilere açıktır.</span>
            <span className="mt-1 rounded-full bg-white/15 px-4 py-2 text-xs font-extrabold">Reklam seçeneklerini inceleyin →</span>
          </a>
        )}
      </div>
    </aside>
  );
}
