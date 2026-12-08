/** Hero arka planında yükselen kıvılcımlar (yalnızca CSS; sabit konumlar, rastgelelik yok → hidrasyon uyumlu). Dekoratif. */
const SPARKS = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37 + 11) % 100, size: 3 + (i % 4) * 2, delay: -((i * 1.7) % 11), dur: 7 + (i % 5) * 1.6,
  color: ["#fbbf24", "#fb7185", "#5eead4", "#a5b4fc", "#fda4af"][i % 5],
}));
export default function HeroSparks() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {SPARKS.map((s, i) => (
        <span key={i} className="hero-spark absolute bottom-0 rounded-full" style={{ left: `${s.left}%`, width: s.size, height: s.size, background: s.color, boxShadow: `0 0 ${s.size * 3}px ${s.color}`, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }} />
      ))}
    </div>
  );
}
