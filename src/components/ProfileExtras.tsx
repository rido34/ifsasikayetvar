import { RING_COLORS, isRingColor } from "@/lib/verified";
import type { BADGES } from "@/lib/badges";

/** Kapak fotoğrafı (Doğrulanmış üye ayrıcalığı). */
export function ProfileCover({ coverKey }: { coverKey: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/api/kapak/${coverKey}`} alt="" className="aspect-[3/1] w-full bg-sky-100 object-cover" data-testid="profile-cover" />
  );
}

/** Avatarın etrafında renkli halka (yalnızca ön tanımlı renkler). Renk yoksa/geçersizse sade sarmalayıcı. */
export function RingWrap({ color, children }: { color?: string | null; children: React.ReactNode }) {
  const hex = isRingColor(color) ? RING_COLORS[color].hex : null;
  return (
    <span className="inline-block shrink-0 rounded-full bg-white" style={hex ? { boxShadow: `0 0 0 3px #fff, 0 0 0 6px ${hex}` } : undefined} data-testid="avatar-ring" data-ring={hex ? color : ""}>
      {children}
    </span>
  );
}

/** Rozet vitrini (kullanıcının seçtiği, kazanılmış en çok 3 rozet). */
export function Showcase({ badges }: { badges: (typeof BADGES)[number][] }) {
  if (!badges.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5" data-testid="showcase">
      {badges.map((b) => (
        <li key={b.id} title={b.hint} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200" data-testid="showcase-badge">
          <span aria-hidden>{b.icon}</span>{b.label}
        </li>
      ))}
    </ul>
  );
}
