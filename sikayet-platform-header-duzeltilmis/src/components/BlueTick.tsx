/**
 * Mavi tik (Doğrulanmış üye). Firma doğrulamasından (yeşil ✔ "Onaylı firma / Firma Yetkilisi") bilerek FARKLI: mavi, tırtıklı mühür + beyaz tik.
 * Yalnızca anonim OLMAYAN paylaşımlarda gösterilir.
 */
export default function BlueTick({ className = "h-4 w-4", title = "Doğrulanmış üye" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={title} className={`inline-block shrink-0 align-[-0.15em] ${className}`} data-testid="blue-tick">
      <title>{title}</title>
      <path fill="#1d9bf0" d="M12 1.6l2.3 1.7 2.8-.2 1.2 2.6 2.6 1.2-.2 2.8L22.4 12l-1.7 2.3.2 2.8-2.6 1.2-1.2 2.6-2.8-.2L12 22.4l-2.3-1.7-2.8.2-1.2-2.6-2.6-1.2.2-2.8L1.6 12l1.7-2.3-.2-2.8 2.6-1.2 1.2-2.6 2.8.2z" />
      <path fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M7.6 12.4l3 3 5.8-6.2" />
    </svg>
  );
}

/** "Doğrulanmış üye" rozeti (profil sayfaları). */
export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 ring-1 ring-sky-200 ${className}`} data-testid="verified-badge">
      <BlueTick className="h-3.5 w-3.5" title="" /> Doğrulanmış üye
    </span>
  );
}
