import Link from "next/link";

const CHANNEL_URL = "https://youtube.com/@ifsadolandrcsayfalar";

const PROGRAMS = [
  { time: "GÜNDEM", title: "Günün dikkat çeken tüketici başlıkları", note: "Gündemdeki gelişmeler ve kamuya açık bilgiler" },
  { time: "DOSYA", title: "İfşa dosyaları ve gelişmeler", note: "Belgeli iddialar, yanıtlar ve güncellemeler" },
  { time: "REHBER", title: "Tüketici hakları kısa rehberi", note: "Başvuru yolları ve pratik bilgilendirme" },
];

export default function TvShowcase() {
  return (
    <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="ifsatv-title" data-testid="ifsatv-showcase">
      <div className="overflow-hidden rounded-[2rem] bg-[#090d18] text-white shadow-xl shadow-slate-900/10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-rose-600 text-lg font-black">TV</span>
            <div>
              <p className="text-[11px] font-extrabold tracking-[.24em] text-rose-300">İFŞA ŞİKAYET VAR</p>
              <h2 id="ifsatv-title" className="text-xl font-black sm:text-2xl">İFŞA TV</h2>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-xs font-bold text-amber-200">
            <span className="h-2 w-2 rounded-full bg-amber-300" /> YAYIN AKIŞI HAZIRLANIYOR
          </span>
        </div>
        <div className="grid gap-0 lg:grid-cols-[1.45fr_1fr]">
          <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_75%_15%,rgba(225,29,72,.32),transparent_40%),linear-gradient(135deg,#171d32,#101827_60%,#251327)] p-6 sm:min-h-[330px] sm:p-9">
            <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />
            <div className="absolute -right-2 -top-10 h-44 w-44 rounded-full border border-white/10" />
            <div className="relative">
              <p className="text-xs font-extrabold tracking-[.25em] text-rose-300">BAĞIMSIZ YAYIN PLATFORMU</p>
              <h3 className="mt-4 max-w-xl text-3xl font-black leading-tight sm:text-5xl">Sesini duyur.<br /><span className="text-rose-300">Gerçeğin peşinde.</span></h3>
              <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">Gündem, tüketici rehberi ve dosya yayınları bu ekranda buluşacak. İlk programlar hazırlanıyor.</p>
            </div>
            <div className="relative mt-8 flex flex-wrap items-center gap-3">
              <Link href="/tv" className="rounded-full bg-rose-600 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-rose-500">TV yayın merkezine git ↗</Link>
              <a href={CHANNEL_URL} target="_blank" rel="noreferrer" className="rounded-full border border-white/20 px-5 py-3 text-sm font-bold text-white hover:bg-white/10">YouTube kanalımız</a>
            </div>
          </div>
          <div className="p-5 sm:p-7">
            <p className="text-xs font-extrabold tracking-[.2em] text-slate-400">PLANLANAN YAYIN KUŞAKLARI</p>
            <div className="mt-4 space-y-3">
              {PROGRAMS.map((program, index) => (
                <div key={program.time} className="rounded-2xl border border-white/10 bg-white/[.045] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[10px] font-black tracking-[.2em] text-rose-300">{program.time}</span>
                    <span className="text-[10px] font-semibold text-slate-500">0{index + 1}</span>
                  </div>
                  <h4 className="mt-2 text-sm font-extrabold">{program.title}</h4>
                  <p className="mt-1 text-xs leading-5 text-slate-400">{program.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-5 text-slate-500">Yayınlar yayımlandığında bu alan otomatik video oynatımı ve tekrar akışı için kullanılacak.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
