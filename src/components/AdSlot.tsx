import { db } from "@/lib/db";

export default async function AdSlot({ slot }: { slot: "home-top" | "home-middle" | "home-bottom" | "home-footer" | "contact-top" | "contact-bottom" | "help-top" | "help-bottom" | "legal-top" | "legal-bottom" | "packages-top" | "packages-bottom" }) {
  const setting = await db.setting.findUnique({ where: { key: `ad:${slot}` } });
  if (!setting) return null;
  let ad: { title?: string; imageUrl?: string; targetUrl?: string; enabled?: boolean };
  try { ad = JSON.parse(setting.value); } catch { return null; }
  if (!ad.enabled || !ad.imageUrl || !ad.targetUrl) return null;
  return (
    <aside className="ad-slot-frame mx-auto my-5 w-full max-w-6xl px-1 sm:my-7 sm:px-4" aria-label="Sponsorlu reklam">
      <div className="ad-slot-card overflow-hidden rounded-[calc(1rem-2px)] bg-white p-2">
        <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Reklam · Sponsorlu</p>
        <a href={ad.targetUrl} target="_blank" rel="sponsored noopener noreferrer" className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ad.imageUrl} alt={ad.title || "Sponsorlu reklam"} className="max-h-36 w-full rounded-xl object-contain sm:max-h-52" loading="lazy" />
        </a>
      </div>
    </aside>
  );
}
