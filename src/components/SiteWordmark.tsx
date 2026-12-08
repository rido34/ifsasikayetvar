export default function SiteWordmark({ variant = "light", className = "" }: { variant?: "light" | "onDark"; className?: string }) {
  const first = variant === "onDark" ? "text-rose-300" : "text-rose-600";
  const rest = variant === "onDark" ? "text-white" : "text-slate-900";
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap tracking-tight ${className}`.trim()}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={48} height={48} className="h-11 w-11 shrink-0 object-contain" />
      <span className="inline-flex items-baseline">
        <span className={first}>İfşa</span>
        <span className={`ml-[0.28em] ${rest}`}>Şikayetvar</span>
      </span>
    </span>
  );
}
