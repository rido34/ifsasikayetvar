/** Firma logosu (varsa) ya da baş harfi. `size`: Tailwind boyut sınıfları (ör. "h-11 w-11"). */
export default function CompanyAvatar({ name, logoKey, className = "h-11 w-11 rounded-xl text-lg", tone = "bg-slate-100 text-slate-600" }: { name: string; logoKey?: string | null; className?: string; tone?: string }) {
  if (logoKey) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/logo/${logoKey}`} alt={`${name} logosu`} loading="lazy" className={`${className} shrink-0 border border-slate-200 bg-white object-contain p-0.5`} />
    );
  }
  return <span aria-hidden className={`grid ${className} shrink-0 place-items-center font-bold ${tone}`}>{name[0]?.toLocaleUpperCase("tr") ?? "?"}</span>;
}
