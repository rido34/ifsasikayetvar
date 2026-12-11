export default function SiteWordmark({ variant = "light", className = "" }: { variant?: "light" | "onDark"; className?: string }) {
  const first = variant === "onDark" ? "text-rose-300" : "text-rose-600";
  const rest = variant === "onDark" ? "text-white" : "text-slate-900";
  return (
    <span className={`site-wordmark inline-flex min-w-0 items-center gap-2 whitespace-nowrap tracking-tight ${className}`.trim()}>
      <span className="site-wordmark-mark relative grid h-12 w-12 shrink-0 place-items-center sm:h-14 sm:w-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand-source/logo-original.jpg" alt="İFŞA Şikayetvar eski kırmızı neon amblemi" width={128} height={128} className="site-wordmark-logo relative z-10 h-full w-full rounded-full object-cover" />
      </span>
      <span className="site-wordmark-name inline-flex min-w-0 items-baseline">
        <span className={`site-wordmark-first ${first}`}>İfşa</span>
        <span className={`ml-[0.22em] ${rest}`}>Şikayetvar</span>
      </span>
    </span>
  );
}
