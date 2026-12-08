import type { Tier } from "@/lib/plans";
// Ücretli "Premium firma" rozeti: mor elmas. Ücretsiz onaylı firma işaretinden (teal ✔) ve üyelerin mavi tikinden ayrıdır.
export function PremiumGem({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M7 3h10l4 6-9 12L3 9l4-6Z" fill="#7c3aed" />
      <path d="M3 9h18M9 3l3 6 3-6M12 9v12M7.5 9 12 21l4.5-12" fill="none" stroke="#ede9fe" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
}
const BADGE: Record<Tier, { label: string; cls: string; title: string }> = {
  STANDART: { label: "Doğrulanmış firma", cls: "bg-violet-50 text-violet-800 ring-violet-200", title: "Doğrulanmış firma: ücretli Standart firma paketi" },
  PROFESYONEL: { label: "Profesyonel firma", cls: "bg-violet-100 text-violet-800 ring-violet-300", title: "Profesyonel firma: ücretli firma paketi" },
  KURUMSAL: { label: "Kurumsal firma", cls: "bg-fuchsia-100 text-fuchsia-900 ring-fuchsia-300", title: "Kurumsal firma: ücretli en kapsamlı firma paketi" },
};
export function PremiumFirmBadge({ small = false, tier = "PROFESYONEL" }: { small?: boolean; tier?: Tier }) {
  const b = BADGE[tier];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-bold ring-1 ${b.cls} ${small ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"}`} title={b.title} data-testid="premium-badge" data-tier={tier}>
      <PremiumGem className={small ? "h-3 w-3" : "h-3.5 w-3.5"} /> {b.label}
    </span>
  );
}
