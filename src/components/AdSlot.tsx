import Link from "next/link";
import { db } from "@/lib/db";

type AdSlotName =
  | "home-top" | "home-middle" | "home-bottom" | "home-footer"
  | "contact-top" | "contact-bottom" | "help-top" | "help-bottom"
  | "legal-top" | "legal-bottom" | "packages-top" | "packages-bottom";

export default async function AdSlot({ slot }: { slot: AdSlotName }) {
  const setting = await db.setting.findUnique({ where: { key: `ad:${slot}` } });
  if (!setting) return null;
  let ad: { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean };
  try { ad = JSON.parse(setting.value); } catch { return null; }
  if (!ad.enabled || !ad.imageUrl || !ad.targetUrl) return null;

  const isHomeHero = slot === "home-top" || slot === "home-middle";
  return (
    <aside className="ad-slot-frame mx-auto my-6 w-full max-w-[1240px] px-1 sm:my-8 sm:px-4 lg:my-10" aria-label="Sponsorlu reklam">
      <div className="ad-slot-card overflow-hidden rounded-[calc(1rem-2px)] bg-white p-2.5 sm:p-3">
        <div className="flex items-center justify-between gap-3 px-2 pb-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-slate-400 sm:text-xs">Reklam · Sponsorlu</p>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-800 sm:text-[10px]">İş ortaklığı</span>
        </div>
        <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="group block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.imageUrl}
            alt={ad.title || "Sponsorlu reklam"}
            className={`w-full rounded-xl object-contain ${isHomeHero ? "max-h-[190px] sm:max-h-[260px] lg:max-h-[300px]" : "max-h-[150px] sm:max-h-[210px] lg:max-h-[240px]"}`}
            loading="lazy"
          />
        </a>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-2 pt-2">
          <span className="min-w-0 truncate text-xs font-semibold text-slate-700">{ad.title || "Sponsorlu içerik"}</span>
          <Link href="/reklam-verin" className="shrink-0 rounded-full bg-slate-950 px-3 py-2 text-[10px] font-extrabold tracking-wide text-white transition hover:bg-rose-700 sm:px-4 sm:text-xs">
            REKLAM VERMEK İÇİN TIKLAYIN
          </Link>
        </div>
      </div>
    </aside>
  );
}
