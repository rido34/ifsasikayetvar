import Link from "next/link";

const CHANNEL_URL = "https://youtube.com/@ifsasikayetvar";

const PROGRAMS = [
  { label: "GÜNDEM", title: "Günün dikkat çeken başlıkları", note: "Gündemdeki gelişmeler ve kamuya açık bilgiler" },
  { label: "DOSYA", title: "İfşa dosyaları ve gelişmeler", note: "Belgeler, yanıtlar ve yeni gelişmeler" },
  { label: "REHBER", title: "Tüketici hakları rehberi", note: "Başvuru yolları ve pratik bilgilendirme" },
];

export default function TvShowcase() {
  return (
    <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="ifsatv-title" data-testid="ifsatv-showcase">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#07090e] text-white shadow-2xl shadow-red-950/20 ring-1 ring-red-950/20">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_0%,rgba(225,29,72,.30),transparent_42%),radial-gradient(ellipse_at_90%_100%,rgba(127,29,29,.25),transparent_45%)]" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}<img src="/ifsa-tv-logo.svg" alt="İFŞA ŞİKAYETVAR TV" className="h-14 w-14 rounded-xl object-cover shadow-lg shadow-red-950/40" />
            <div><p className="text-[10px] font-black tracking-[.28em] text-red-300">İFŞA ŞİKAYET VAR</p><h2 id="ifsatv-title" className="text-xl font-black sm:text-2xl">İFŞA TV</h2></div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 px-3 py-1.5 text-[11px] font-black tracking-wide text-red-200"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> DİJİTAL YAYIN MERKEZİ</span>
        </div>
        <div className="grid gap-7 p-5 sm:p-8 lg:grid-cols-[1.45fr_.8fr] lg:items-center">
          <div>
            <div className="relative overflow-hidden rounded-[1.5rem] border border-red-500/40 bg-[#030406] p-2 shadow-[0_0_55px_rgba(220,38,38,.16)]">
              <div className="absolute inset-2 rounded-[1.1rem] border border-white/10" />
              <div className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-[1rem] bg-[radial-gradient(ellipse_at_50%_45%,rgba(185,28,28,.35),transparent_48%),linear-gradient(135deg,#151015,#030406_65%)] px-5 text-center">
                <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-red-400/30 bg-black/60 px-3 py-1.5 text-[9px] font-black tracking-[.2em] text-red-200"><span className="h-1.5 w-1.5 rounded-full bg-red-500" /> İFŞA TV</div>
                <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-red-300/40 bg-gradient-to-br from-red-500 to-red-950 text-2xl shadow-xl shadow-red-950/50 sm:h-20 sm:w-20 sm:text-3xl">▶</div>
                <p className="text-[10px] font-black tracking-[.35em] text-red-300 sm:text-xs">GERÇEĞİN SESİ</p>
                <h3 className="mt-2 text-2xl font-black tracking-tight sm:text-4xl">İFŞA <span className="text-red-500">TV</span></h3>
                <p className="mt-2 max-w-md text-xs leading-5 text-slate-400 sm:text-sm">Gündem, tüketici dosyaları ve bilgilendirici yayınlar tek ekranda.</p>
                <span className="absolute bottom-4 right-5 text-[9px] font-bold tracking-[.2em] text-white/30">ifsasikayetvar.com/tv</span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-[10px] font-black tracking-[.2em] text-red-300">İFŞA TV YAYIN MERKEZİ</p><p className="mt-1 text-sm text-slate-300">Yeni yayınları ve video arşivini keşfet.</p></div>
              <Link href="/tv" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-red-600 to-rose-600 px-6 py-3 text-sm font-black text-white shadow-lg shadow-red-950/40 transition hover:-translate-y-0.5 hover:brightness-110">TV’yi aç <span aria-hidden>↗</span></Link>
            </div>
          </div>
          <aside>
            <p className="text-[10px] font-black tracking-[.25em] text-slate-500">YAYIN KUŞAKLARI</p>
            <div className="mt-3 space-y-3">{PROGRAMS.map((item,index)=><div key={item.label} className="rounded-2xl border border-white/10 bg-white/[.04] p-4 transition hover:border-red-500/40 hover:bg-red-950/20"><div className="flex items-center justify-between"><span className="text-[10px] font-black tracking-[.2em] text-red-300">{item.label}</span><span className="text-[10px] font-bold text-slate-600">0{index+1}</span></div><h4 className="mt-2 text-sm font-extrabold">{item.title}</h4><p className="mt-1 text-xs leading-5 text-slate-400">{item.note}</p></div>)}</div>
            <a href={CHANNEL_URL} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-xs font-bold text-slate-200 transition hover:border-red-400/50 hover:bg-white/5">▶ Resmî YouTube kanalımız <span aria-hidden>↗</span></a>
          </aside>
        </div>
      </div>
    </section>
  );
}
