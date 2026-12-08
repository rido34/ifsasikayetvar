import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { weeklyData } from "@/lib/rawdb";
import { addWeeks, compareWeeks, isoWeekOf, parseWeekSlug, weekLabel, weekRange, weekSlug } from "@/lib/isoweek";
import CompanyAvatar from "@/components/CompanyAvatar";
import EmptyState from "@/components/EmptyState";
import ShareButtons from "@/components/ShareButtons";
import JsonLd from "@/components/JsonLd";
import { appUrl, pageAlternates, SITE_NAME } from "@/config/site";

export const dynamic = "force-dynamic";

function resolve(slug: string) {
  const w = parseWeekSlug(slug);
  if (!w || slug !== weekSlug(w)) return null; // tek biçim: 2026-09 (yönlendirme yerine 404; kanonik bağlantı tek)
  const now = isoWeekOf(new Date());
  if (compareWeeks(w, now) > 0) return null; // gelecek hafta yok
  return { w, now, current: compareWeeks(w, now) === 0 };
}

export async function generateMetadata({ params }: { params: Promise<{ hafta: string }> }): Promise<Metadata> {
  const slug = (await params).hafta;
  const r = resolve(slug);
  if (!r) return { title: "Hafta bulunamadı", robots: { index: false, follow: false } };
  const { start, end } = weekRange(r.w);
  const d = await weeklyData(start, end, 3);
  const label = weekLabel(r.w);
  const title = `${r.w.year} ${r.w.week}. Hafta En Çok Şikayet Edilen Firmalar (${label})`;
  const top = d.firms.map((f, i) => `${i + 1}. ${f.name} (${f.n})`).join(", ");
  const description = d.total ? `${label} haftasında yayınlanan ${d.total} şikayete göre en çok şikayet edilen firmalar: ${top}.` : `${label} haftasında henüz yayınlanmış şikayet yok.`;
  const image = { url: `/api/og/haftalik/${slug}?v=${d.total}`, width: 1200, height: 630, alt: title, type: "image/png" };
  return {
    title, description,
    alternates: pageAlternates(`/haftalik/${slug}`),
    // Boş hafta: ince içerik, arama motorlarına kapalı (veri gelince kendiliğinden açılır)
    robots: d.total ? undefined : { index: false, follow: true },
    openGraph: { type: "article", siteName: SITE_NAME, locale: "tr_TR", title, description, url: `/haftalik/${slug}`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function WeekPage({ params }: { params: Promise<{ hafta: string }> }) {
  const slug = (await params).hafta;
  const r = resolve(slug);
  if (!r) notFound();
  const { w, current } = r;
  const { start, end } = weekRange(w);
  const d = await weeklyData(start, end, 10);
  const label = weekLabel(w);
  const prev = addWeeks(w, -1), next = addWeeks(w, 1);
  const max = Math.max(1, ...d.firms.map((f) => f.n));
  const url = `${appUrl()}/haftalik/${slug}`;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Haftalık", item: `${appUrl()}/haftalik` },
        { "@type": "ListItem", position: 2, name: `${w.year} ${w.week}. hafta`, item: url },
      ] }} />
      {d.firms.length > 0 && <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${label} en çok şikayet edilen firmalar`, itemListElement: d.firms.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: f.name, url: `${appUrl()}/firma/${f.slug}` })) }} />}
      <nav className="text-sm text-slate-500"><Link href="/haftalik" className="hover:text-brand-700">Haftalık</Link> / {w.year} {w.week}. hafta</nav>
      <h1 className="mt-2 text-2xl font-extrabold">📅 {w.year} {w.week}. Hafta: En Çok Şikayet Edilen Firmalar</h1>
      <p className="mt-1 text-sm text-slate-600" data-testid="week-label">{label}{current && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Bu hafta · devam ediyor</span>}</p>
      <p className="mt-1 text-xs text-slate-500">Bu hafta (Pazartesi–Pazar, Türkiye saati) sitede yayınlanan gerçek şikayetlerden otomatik hazırlanır.</p>

      {d.total === 0 ? (
        <div className="mt-6" data-testid="week-empty">
          <EmptyState icon="📭" title={current ? "Bu hafta henüz yayınlanmış şikayet yok" : "Bu hafta yayınlanmış şikayet yok"} secondary={{ href: "/haftalik", label: "Diğer haftalar" }}>
            Liste yalnızca gerçek verilerle hazırlanır; bu hafta için gösterilecek şikayet bulunmuyor.
          </EmptyState>
        </div>
      ) : (
        <>
          <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900" data-testid="week-total">Bu hafta <b>{d.total}</b> şikayet yayınlandı.</p>
          <section className="card mt-4 p-5" aria-labelledby="firmalar">
            <h2 id="firmalar" className="text-lg font-extrabold">En çok şikayet edilen firmalar</h2>
            <ol className="mt-3 space-y-1.5" data-testid="week-firms">
              {d.firms.map((f, i) => (
                <li key={f.id}>
                  <Link href={`/firma/${f.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${i === 0 ? "bg-amber-300 text-amber-950" : i === 1 ? "bg-slate-300 text-slate-800" : i === 2 ? "bg-orange-300 text-orange-950" : "bg-slate-100 text-slate-500"}`}>{i + 1}</span>
                    <CompanyAvatar name={f.name} logoKey={f.logoKey} className="h-9 w-9 rounded-lg text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{f.name} {f.claimed && <span className="text-brand-600" title="Onaylı firma hesabı">✔</span>}</span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-rose-500" style={{ width: `${Math.max(4, (f.n / max) * 100)}%` }} /></span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">{f.answered} cevaplandı · {f.resolved} çözüldü</span>
                    </span>
                    <span className="text-right"><b className="block text-sm" data-testid="week-firm-count">{f.n}</b><span className="block text-[11px] text-slate-400">şikayet</span></span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <section className="card p-5" aria-labelledby="kategoriler">
              <h2 id="kategoriler" className="font-extrabold">En çok şikayet alan kategoriler</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {d.categories.map((c) => <li key={c.slug} className="flex justify-between"><Link href={`/sikayetler?kategori=${c.slug}`} className="hover:text-brand-700">{c.name}</Link><b>{c.n}</b></li>)}
              </ul>
            </section>
            <section className="card p-5" aria-labelledby="banada">
              <h2 id="banada" className="font-extrabold">En çok “Bana da oldu” alanlar</h2>
              {d.complaints.length ? (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {d.complaints.map((c) => <li key={c.id}><Link href={`/sikayet/${c.id}`} className="block hover:text-brand-700"><span className="line-clamp-1 font-semibold">{c.title}</span><span className="text-xs text-slate-500">{c.company} · 🙋 {c.meTooCount}</span></Link></li>)}
                </ul>
              ) : <p className="mt-2 text-sm text-slate-500">Bu hafta henüz “Bana da oldu” oyu yok.</p>}
            </section>
          </div>
        </>
      )}
      <div className="mt-6"><ShareButtons url={url} text={`${w.year} ${w.week}. hafta en çok şikayet edilen firmalar (${label})`} label="Bu listeyi paylaş" /></div>
      <nav className="mt-6 flex items-center justify-between text-sm font-semibold" aria-label="Haftalar arası gezinme">
        <Link href={`/haftalik/${weekSlug(prev)}`} className="text-brand-700" data-testid="week-prev">← {prev.year} {prev.week}. hafta</Link>
        {!current ? <Link href={`/haftalik/${weekSlug(next)}`} className="text-brand-700" data-testid="week-next">{next.year} {next.week}. hafta →</Link> : <span />}
      </nav>
    </div>
  );
}
