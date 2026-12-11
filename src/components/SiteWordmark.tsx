export default function SiteWordmark({ variant = "light", className = "" }: { variant?: "light" | "onDark"; className?: string }) {
  const first = variant === "onDark" ? "text-rose-300" : "text-rose-600";
  const rest = variant === "onDark" ? "text-white" : "text-slate-900";
  return (
    <span className={`site-wordmark inline-flex min-w-0 items-center gap-2 whitespace-nowrap tracking-tight ${className}`.trim()}>
      <span className="site-wordmark-mark relative grid h-11 w-11 shrink-0 place-items-center sm:h-12 sm:w-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="" width={48} height={48} className="relative z-10 h-full w-full object-contain" />
        <span aria-hidden="true" className="site-wordmark-orbit" />
      </span>
      <span className="site-wordmark-name inline-flex min-w-0 items-baseline">
        <span className={`site-wordmark-first ${first}`}>İfşa</span>
        <span className={`ml-[0.22em] ${rest}`}>Şikayetvar</span>
      </span>
    </span>
  );
}
