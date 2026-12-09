import Link from "next/link";
import { db } from "@/lib/db";

type AdSlotName = "home-top" | "home-middle" | "home-bottom" | "home-footer" | "global-top" | "global-bottom" | "contact-top" | "contact-bottom" | "help-top" | "help-bottom" | "legal-top" | "legal-bottom" | "packages-top" | "packages-bottom";

export default async function AdSlot({ slot }: { slot: AdSlotName }) {
  const setting = await db.setting.findUnique({ where: { key: `ad:${slot}` } });
  let ad: { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean } = {};
  try { ad = JSON.parse(setting?.value || "{}"); } catch {}
  const active = Boolean(ad.enabled && ad.imageUrl && ad.targetUrl);

  return (
    <aside className={`ad-slot-frame ad-slot-frame--${slot} mx-auto my-5 w-full max-w-7xl px-1 sm:my-7 sm:px-4`} aria-label="Sponsorlu reklam alanı">
      <div className="ad-slot-card overflow-hidden rounded-[calc(1rem-2px)] bg-white p-2 sm:p-3">
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <p className="text-[10px] font-black uppercase tracking-[.18em] text-slate-500 sm:text-xs">Reklam · Sponsorlu</p>
          <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-800 sm:text-[10px]">TANITIM ALANI</span>
        </div>
        {active ? (
          <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="ad-slot-link block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} className="ad-slot-image w-full rounded-xl object-contain" loading="lazy" />
          </a>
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
