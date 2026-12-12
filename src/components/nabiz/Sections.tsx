"use client";
import Link from "next/link";
import AnimatedNumber from "./AnimatedNumber";
import { useNabiz } from "./NabizProvider";
import { NewestFeed, ResolvedFeed, LivePill } from "./Feeds";
import SiteWordmark from "@/components/SiteWordmark";

/** Sayfanın en üstündeki ince koyu şerit: çözülen toplam + Canlı İzle bağlantısı. */
export function TopStrip() {
  const { data } = useNabiz();
  return (
    <div className="bg-[#17132e] text-white" data-testid="top-strip">
      <div className="mx-auto flex h-11 max-w-6xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-[11px] font-medium text-indigo-200 sm:text-sm">Mutlu sona ulaşan</span>
          <span className="text-base font-extrabold text-amber-300 sm:text-xl" data-testid="strip-resolved"><AnimatedNumber value={data.totals.resolved} /></span>
        </div>
        <Link href="/canli" className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-lg shadow-rose-900/30 transition hover:scale-105 sm:text-xs">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" /><span className="relative inline-flex h-2 w-2 rounded-full bg-white" /></span>
          Nabzı izle
        </Link>
      </div>
    </div>
  );
}

function Stat({ label, children, tone }: { label: string; children: React.ReactNode; tone: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
      <span className={`absolute -right-5 -top-5 h-16 w-16 rounded-full opacity-30 blur-xl ${tone}`} />
      <div className="text-2xl font-black text-white sm:text-3xl">{children}</div>
      <div className="mt-0.5 text-xs font-medium text-indigo-200">{label}</div>
    </div>
  );
}

/** "Nabız Panosu": dört animasyonlu sayaç. Veri yokken 0 gösterir, çözüm oranı "—" olur. */
export function PulseBoard() {
  const { data } = useNabiz();
  const t = data.totals;
  const rate = t.total ? Math.round((t.resolved / t.total) * 100) : 0;
  return (
    <section aria-label="Nabız panosu" className="relative mx-auto -mt-10 max-w-6xl px-4" data-testid="pulse-board">
      <div className="overflow-hidden rounded-3xl bg-[#17132e] p-4 shadow-2xl shadow-indigo-950/30 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 64 24" className="h-6 w-16 text-rose-400" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path className="nabiz-ecg" d="M0 12h14l5-9 7 18 6-12 4 3h28" />
            </svg>
            <h2 className="text-lg font-extrabold text-white">Nabız Panosu</h2>
          </div>
          <LivePill dark />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="yayındaki şikayet" tone="bg-amber-400"><AnimatedNumber value={t.total} /></Stat>
          <Stat label="çözüme kavuşan" tone="bg-teal-400"><AnimatedNumber value={t.resolved} /></Stat>
          <Stat label="dönüş yapan firma" tone="bg-sky-400"><AnimatedNumber value={t.responders} /></Stat>
          <Stat label="çözüm oranı" tone="bg-rose-400"><AnimatedNumber value={rate} suffix="%" dash={t.total === 0} /></Stat>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-indigo-100">
          <span className="rounded-full bg-white/10 px-3 py-1">Bugün gelen: <b className="text-amber-300"><AnimatedNumber value={t.newToday} /></b></span>
          <span className="rounded-full bg-white/10 px-3 py-1">Bugün çözülen: <b className="text-teal-300"><AnimatedNumber value={t.resolvedToday} /></b></span>
        </div>
      </div>
    </section>
  );
}

/** İki sütun: yeni sesler + mutlu sonlar. */
export function FeedsSection() {
  const { data } = useNabiz();
  return (
    <section className="mx-auto mt-10 grid max-w-6xl gap-5 px-4 lg:grid-cols-2">
      <div className="rounded-3xl border border-amber-200 bg-gradient-to-b from-amber-50 to-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div><h2 className="text-lg font-extrabold text-slate-900">🔥 Şimdi Konuşulanlar</h2><p className="mt-0.5 text-[11px] text-slate-500">Son 4 gerçek, onaylı şikayet · Yeni onaylar otomatik eklenir</p></div>
          <Link href="/sikayetler" className="text-xs font-bold text-amber-700 hover:underline">Tüm onaylananlar →</Link>
        </div>
        <NewestFeed />
      </div>
      <div className="rounded-3xl border border-teal-200 bg-gradient-to-b from-teal-50 to-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-slate-900">🎉 Mutlu Sonlar</h2>
          <span className="rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-bold text-teal-800">
            bugün <AnimatedNumber value={data.totals.resolvedToday} /> çözüm
          </span>
        </div>
        <ResolvedFeed />
      </div>
    </section>
  );
}

function Bar({ pct, tone }: { pct: number; tone: string }) {
  return <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full rounded-full ${tone} nabiz-bar`} style={{ width: `${Math.max(4, pct)}%` }} /></span>;
}

export function RankingsSection() {
  const { data } = useNabiz();
  const max = Math.max(1, ...data.trending.map((c) => c.n));
  return (
    <section className="mx-auto mt-6 grid max-w-6xl gap-5 px-4 lg:grid-cols-2">
      <div className="card p-5">
        <h2 className="mb-1 text-lg font-extrabold">📈 Haftanın Yükselenleri</h2>
        <p className="mb-3 text-xs text-slate-500">Son 7 günde en çok şikayet alan firmalar</p>
        {data.trending.length ? (
          <ol className="space-y-3" data-testid="trending">
            {data.trending.map((c, i) => (
              <li key={c.slug} className="flex items-center gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-black text-indigo-700">{i + 1}</span>
                <Link href={`/firma/${c.slug}`} className="min-w-0 flex-1 text-sm font-semibold hover:underline">
                  <span className="flex justify-between gap-2"><span className="truncate">{c.name}</span><span className="text-xs font-bold text-slate-500">{c.n} şikayet</span></span>
                  <Bar pct={(c.n / max) * 100} tone="bg-gradient-to-r from-indigo-400 to-violet-500" />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Bu hafta henüz hareket yok. Şikayetler geldikçe yükselen firmalar burada sıralanacak.</p>
        )}
      </div>
      <div className="card p-5">
        <h2 className="mb-1 text-lg font-extrabold">🤝 Dönüş Yapanlar</h2>
        <p className="mb-3 text-xs text-slate-500">Şikayetlere en çok cevap veren firmalar</p>
        {data.responders.length ? (
          <ol className="space-y-3" data-testid="responders">
            {data.responders.map((c, i) => {
              const pct = Math.round((c.answered / c.total) * 100);
              return (
                <li key={c.slug} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-100 text-xs font-black text-teal-700">{i + 1}</span>
                  <Link href={`/firma/${c.slug}`} className="min-w-0 flex-1 text-sm font-semibold hover:underline">
                    <span className="flex justify-between gap-2"><span className="truncate">{c.name}</span><span className="text-xs font-bold text-teal-700">%{pct} cevap</span></span>
                    <Bar pct={pct} tone="bg-gradient-to-r from-teal-400 to-emerald-500" />
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Henüz cevap veren firma yok. Firmalar şikayetleri yanıtladıkça cevap oranları burada görünecek.</p>
        )}
      </div>
    </section>
  );
}

/** Tam ekran canlı izleme düzeni: koyu zemin, iki akış, büyük sayaçlar, durdur/kapat. */
export function LiveWall() {
  const { data, paused, setPaused } = useNabiz();
  const t = data.totals;
  return (
    <div className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#0f0c22] text-white" data-testid="live-wall">
      <div className="nabiz-aurora pointer-events-none absolute inset-0 opacity-60" />
      <header className="relative flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-3">
        <Link href="/" aria-label="Kapat" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg hover:bg-white/20">✕</Link>
        <div className="min-w-0">
          <Link href="/" aria-label="İFŞA ana sayfa" className="inline-flex rounded-lg outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-rose-400"><SiteWordmark variant="onDark" className="text-sm font-extrabold sm:text-base" /></Link>
          <h1 className="text-lg font-black tracking-tight sm:text-xl">Nabzı İzle</h1>
        </div>
        <nav aria-label="Hızlı site bağlantıları" className="order-3 flex w-full flex-wrap items-center gap-2 border-t border-white/10 pt-2 sm:order-none sm:ml-3 sm:w-auto sm:border-0 sm:pt-0">
          <Link href="/tv/film-izle" className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-white/20">🎬 Film İzle</Link>
          <Link href="/tv" className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-white/20">📺 İFŞA TV</Link>
          <Link href="/sikayet-yaz" className="rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-3 py-2 text-[11px] font-extrabold text-white shadow-lg shadow-rose-950/30 transition hover:brightness-110">✍ Şikâyet Yaz</Link>
          <Link href="/giris" className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-white/20">👤 Üye Ol / Giriş</Link>
        </nav>
        <LivePill dark />
        <div className="ml-auto flex items-center gap-2 text-right sm:gap-4">
          <div><div className="text-[11px] text-indigo-200">Mutlu sona ulaşan</div><div className="text-xl font-black text-amber-300 sm:text-3xl"><AnimatedNumber value={t.resolved} /></div></div>
          <div className="hidden sm:block"><div className="text-[11px] text-indigo-200">Bugün çözülen</div><div className="text-xl font-black text-teal-300 sm:text-3xl"><AnimatedNumber value={t.resolvedToday} /></div></div>
          <button onClick={() => setPaused(!paused)} className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20">{paused ? "▶ Devam et" : "⏸ Durdur"}</button>
        </div>
      </header>
      <div className="relative grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 lg:grid-cols-2 lg:overflow-hidden">
        <section className="flex flex-col rounded-3xl bg-white/[0.05] p-4 ring-1 ring-white/10 lg:min-h-0">
          <h2 className="mb-3 text-base font-extrabold text-amber-300">🔥 Yeni sesler</h2>
          <div className="pr-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"><NewestFeed dark /></div>
        </section>
        <section className="flex flex-col rounded-3xl bg-white/[0.05] p-4 ring-1 ring-white/10 lg:min-h-0">
          <h2 className="mb-3 text-base font-extrabold text-teal-300">🎉 Mutlu sonlar</h2>
          <div className="pr-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"><ResolvedFeed dark /></div>
        </section>
      </div>
    </div>
  );
}
