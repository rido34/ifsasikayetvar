"use client";
import Link from "next/link";
import { useNabiz } from "./NabizProvider";
import { rel } from "./Feeds";
import type { NabizItem } from "@/lib/rawdb";

export type HeroCategory = { name: string; slug: string; icon: string; count: number };

type Entry = { item: NabizItem; resolved: boolean };

/** Yeni şikayetler ile "mutlu sonları" sırayla harmanlar (aynı kayıt iki kez girmez). Yalnızca gerçek, onaylı kayıtlar; başlık/firma/kategori dışında kişi bilgisi yoktur. */
function mix(newest: NabizItem[], resolved: NabizItem[]): Entry[] {
  const out: Entry[] = [];
  const seen = new Set<string>();
  const resolvedIds = new Set(resolved.map((r) => r.id));
  const max = Math.max(newest.length, resolved.length);
  for (let k = 0; k < max; k++) {
    for (const [it, isRes] of [[newest[k], false], [resolved[k], true]] as const) {
      if (it && !seen.has(it.id)) { seen.add(it.id); out.push({ item: it, resolved: isRes || resolvedIds.has(it.id) }); }
    }
  }
  return out.slice(0, 10);
}

function Card({ e, now, fresh, delay }: { e: Entry; now: number; fresh: boolean; delay?: number }) {
  const i = e.item;
  return (
    <li className={`pb-2.5 ${delay != null ? "hero-rise" : ""}`} style={delay != null ? { animationDelay: `${delay}ms` } : undefined}>
      <Link
        href={`/sikayet/${i.id}`}
        className={`group flex gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-lg shadow-indigo-950/20 transition hover:-translate-y-0.5 ${fresh ? "ring-2 ring-amber-300" : ""}`}
        data-testid="hero-card"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-100 to-rose-100 text-xl" aria-hidden>{i.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[11px] text-slate-500">
            <b className="truncate text-slate-800">{i.company}</b>
            <span className="ml-auto shrink-0 tabular-nums" suppressHydrationWarning>{rel(i.at, now)}</span>
          </span>
          <span className="mt-0.5 line-clamp-2 block text-sm font-bold leading-snug group-hover:text-indigo-700">{i.title}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
            {e.resolved ? <span className="rounded-full bg-teal-100 px-2 py-0.5 text-teal-800">✓ Mutlu son{i.days != null ? (i.days === 0 ? " · aynı gün" : ` · ${i.days} günde`) : ""}</span>
              : i.answered ? <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-800">Firma cevapladı</span>
              : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">Cevap bekliyor</span>}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{i.category}</span>
            {i.meTooCount > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">🙋 {i.meTooCount}</span>}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Neon "İFŞA" madalyonu: kırmızı neon logo (siyah zemin "screen" karışımıyla şeffaflaşır), dışa yayılan ses halkaları, yörüngede dönen simgeler. Dekoratif, sadece CSS. */
function Stage() {
  const orbit = [["📣", "0s"], ["⚠️", "-4s"], ["✓", "-8s"], ["⭐", "-12s"]] as const;
  return (
    <div className="relative mx-auto grid h-56 w-full max-w-[18rem] place-items-center" aria-hidden data-testid="hero-stage">
      {[0, 1, 2].map((k) => <span key={k} className="hero-wave absolute h-36 w-36 rounded-full border-2 border-rose-400/70" style={{ animationDelay: `${k * 1.2}s` }} />)}
      <span className="hero-glow absolute h-44 w-44 rounded-full bg-rose-600/40 blur-2xl" />
      {orbit.map(([ic, d], k) => (
        <span key={k} className="hero-orbit absolute inset-0" style={{ animationDelay: d }}>
          <span className="hero-orbit-in absolute left-1/2 top-0 -ml-4 grid h-8 w-8 place-items-center rounded-full bg-white text-sm font-black text-teal-600 shadow-lg shadow-rose-900/40" style={{ animationDelay: d }}>{ic}</span>
        </span>
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-512.webp" alt="" width={512} height={512} className="hero-neon relative h-40 w-40 rounded-full object-cover" style={{ mixBlendMode: "screen" }} />
    </div>
  );
}

/** Yaz → Firma cevaplasın → Mutlu son: sırayla yanan üç adım. */
function Steps() {
  const steps = [["✍️", "Yaz", "Derdini anlat"], ["🏢", "Firma cevaplasın", "Ulaşır, yanıt verir"], ["🎉", "Mutlu son", "Çözülünce herkes görür"]] as const;
  return (
    <ol className="relative mt-4 grid grid-cols-3 gap-2" data-testid="hero-steps">
      <span className="absolute left-[16%] right-[16%] top-5 h-0.5 overflow-hidden rounded bg-white/15" aria-hidden><span className="hero-flow block h-full w-1/3 rounded bg-gradient-to-r from-transparent via-amber-300 to-transparent" /></span>
      {steps.map(([ic, t, d], k) => (
        <li key={t} className="hero-step relative rounded-2xl bg-white/10 px-1.5 pb-2.5 pt-2 text-center ring-1 ring-white/15" style={{ animationDelay: `${k * 3}s` }}>
          <span className="hero-step-ic mx-auto grid h-8 w-8 place-items-center rounded-full bg-[#2a1f6b] text-base ring-2 ring-white/20" style={{ animationDelay: `${k * 3}s` }}>{ic}</span>
          <span className="mt-1 block text-[11.5px] font-extrabold leading-tight text-white">{k + 1}. {t}</span>
          <span className="mt-0.5 block text-[10px] leading-tight text-indigo-200">{d}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Ana sayfa hero'sundaki "Şu an sahada" vitrini (sabit çizimin yerine).
 * - Gerçek şikayet varsa: dikey, kendiliğinden akan kart şeridi (dokununca/üzerine gelince durur; yeni gelen kart vurgulanır).
 * - Hiç yoksa: sahte içerik YOK; dürüst bir "sahne hazır" kartı.
 * - Altta: bu hafta en çok konuşulan firmalar (varsa) ve yatay akan gerçek kategori çipleri (her durumda canlı).
 * Hareket `prefers-reduced-motion` altında kapanır.
 */
export default function HeroLive({ categories }: { categories: HeroCategory[] }) {
  const { data, fresh, now } = useNabiz();
  const list = mix(data.newest, data.resolved);
  const scroll = list.length >= 4;
  const chips = categories.slice(0, 16);
  return (
    <div className="relative" data-testid="hero-live">
      <div className="hero-glow pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-rose-500/30 via-indigo-400/20 to-teal-300/30 blur-2xl" aria-hidden />
      <div className="relative overflow-hidden rounded-3xl bg-white/10 p-3.5 ring-1 ring-white/20 backdrop-blur-md sm:p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5" aria-hidden><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-80" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-400" /></span>
          <h2 className="text-sm font-extrabold tracking-wide text-white">Şu an sahada</h2>
          {data.totals.newToday > 0 && <span className="rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-extrabold text-slate-900" data-testid="hero-today">bugün +{data.totals.newToday}</span>}
          <Link href="/canli" className="ml-auto text-[11px] font-bold text-indigo-100 hover:text-white">Canlı izle →</Link>
        </div>

        {list.length === 0 ? (
          <div data-testid="hero-empty">
            <Stage />
            <div className="mt-1 text-center">
              <p className="text-lg font-black leading-tight text-white">Sahne hazır, <span className="bg-gradient-to-r from-amber-300 to-rose-300 bg-clip-text text-transparent">ilk ses senin.</span></p>
              <p className="mx-auto mt-1 max-w-[17rem] text-[13px] text-indigo-100/90">Yayına giren şikayetler burada canlı canlı akacak.</p>
            </div>
            <Steps />
            <Link href="/sikayet-yaz" className="hero-cta mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-300 px-5 py-3.5 text-sm font-black text-slate-900" data-testid="hero-empty-cta">✍️ İlk şikayeti sen yaz</Link>
          </div>
        ) : scroll ? (
          <div className="hero-ticker relative h-[17.5rem] overflow-hidden sm:h-[19rem]" data-testid="hero-ticker">
            <ul className="hero-ticker-track" style={{ ["--d" as string]: `${Math.max(24, list.length * 6)}s` }}>
              {list.map((e) => <Card key={e.item.id} e={e} now={now} fresh={fresh.has("n:" + e.item.id) || fresh.has("r:" + e.item.id)} />)}
            </ul>
            <ul className="hero-ticker-track hero-dup" aria-hidden style={{ ["--d" as string]: `${Math.max(24, list.length * 6)}s` }}>
              {list.map((e) => <Card key={e.item.id} e={e} now={now} fresh={false} />)}
            </ul>
          </div>
        ) : (
          <ul data-testid="hero-static">
            {list.map((e, k) => <Card key={e.item.id} e={e} now={now} fresh={fresh.has("n:" + e.item.id)} delay={k * 120} />)}
          </ul>
        )}

        {data.trending.length > 0 && (
          <div className="mt-3" data-testid="hero-trending">
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-indigo-200">🔥 Bu hafta en çok konuşulan</div>
            <div className="nabiz-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {data.trending.map((c) => (
                <Link key={c.slug} href={`/firma/${c.slug}`} className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-white/25">
                  {c.name} <span className="ml-1 rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] text-slate-900">{c.n}</span>{!!c.meToo && <span className="ml-1 text-[10px] text-amber-200">🙋 {c.meToo}</span>}
                </Link>
              ))}
            </div>
          </div>
        )}

        {chips.length > 0 && (
          <div className="hero-chips relative mt-3 overflow-hidden" data-testid="hero-chips" aria-label="Kategoriler">
            <div className="hero-chips-track flex w-max gap-2">
              {[0, 1].map((dup) => (
                <div key={dup} className={`flex shrink-0 gap-2 pr-2 ${dup ? "hero-dup" : ""}`} aria-hidden={dup ? true : undefined}>
                  {chips.map((c) => (
                    <Link key={c.slug} href={`/sikayetler?kategori=${c.slug}`} tabIndex={dup ? -1 : undefined} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-indigo-50 ring-1 ring-white/15 hover:bg-white/20">
                      <span aria-hidden>{c.icon}</span>{c.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
