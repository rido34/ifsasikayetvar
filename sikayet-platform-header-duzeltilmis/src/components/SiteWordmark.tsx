export default function SiteWordmark({ variant = "light", className = "" }: { variant?: "light" | "onDark"; className?: string }) {
  const first = variant === "onDark" ? "text-emerald-300" : "text-brand-600";
  const rest = variant === "onDark" ? "text-white" : "text-slate-900";
  return (
    <span className={`inline-flex items-baseline whitespace-nowrap tracking-tight ${className}`.trim()}>
      <span className={first}>İfşa</span>
      <span className={`ml-[0.28em] ${rest}`}>Şikayetvar</span>
    </span>
  );
}
