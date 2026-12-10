import Link from "next/link";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import ConsumerRadar from "@/components/ConsumerRadar";
import { consumerRadarData } from "@/lib/rawdb";
import { appUrl, pageAlternates, SITE_NAME } from "@/config/site";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const data = await consumerRadarData(), hasData = data.currentTotal + data.previousTotal > 0;
  return {
    title: "Tüketici Radarı: Son 7 Günün Şikâyet Konuları ve Firmalar",
    description: "İFŞA Şikayetvar'da son 7 günde yayınlanan gerçek tüketici şikâyetlerinin konu ve firma dağılımını, önceki 7 günle karşılaştırmalı inceleyin.",
    alternates: pageAlternates("/tuketici-radari"),
    robots: hasData ? undefined : { index: false, follow: true },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "tr_TR", title: "Tüketici Radarı | İFŞA Şikayetvar", description: "Son 7 günün yayınlanmış tüketici şikâyetleri: öne çıkan konular, firmalar ve dönemsel değişim.", url: "/tuketici-radari" },
  };
}
export default async function ConsumerRadarPage() {
  const data = await consumerRadarData(), base = appUrl();
  return <main className="mx-auto max-w-6xl px-4 py-8">
    <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana sayfa", item: base },
      { "@type": "ListItem", position: 2, name: "Tüketici Radarı", item: `${base}/tuketici-radari` },
    ] }} />
    <nav className="text-sm text-slate-500"><Link href="/" className="hover:underline">Ana sayfa</Link> / Tüketici Radarı</nav>
    <header className="mt-3 rounded-3xl bg-gradient-to-br from-[#17132e] via-[#28205c] to-[#14586b] p-6 text-white sm:p-9">
      <p className="text-xs font-black uppercase tracking-[.22em] text-amber-300">İFŞA Şikayetvar · Açık tüketici verisi</p>
      <h1 className="mt-2 text-3xl font-black sm:text-4xl">Türkiye'nin Tüketici Radarı</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">Platformda yayınlanan şikâyetlerin son 7 günlük konu ve firma dağılımını incele. Hangi sorunların daha çok gündeme geldiğini, önceki dönemle karşılaştırmalı gör.</p>
    </header>
    <ConsumerRadar data={data} />
    <section className="mt-8 grid gap-4 md:grid-cols-2">
      <article className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-extrabold text-slate-900">Veriler nasıl hesaplanıyor?</h2><p className="mt-2 text-sm leading-6 text-slate-600">Son 7 gün içinde yayına alınmış ve yönetim onayından geçmiş şikâyetler sayılır. Önceki 7 günlük dönemle aynı yöntem kullanılarak karşılaştırılır. Temsili/demo kayıtlar, onay bekleyen içerikler ve kaldırılmış bildirimler hesaba katılmaz.</p></article>
      <article className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-extrabold text-slate-900">Bu liste ne anlama geliyor?</h2><p className="mt-2 text-sm leading-6 text-slate-600">Liste, platforma gönderilmiş ve yayınlanmış kullanıcı deneyimlerinin dağılımını gösterir. Bir firmaya ait şikâyet sayısı tek başına iddianın doğrulandığı veya firmanın hukuka aykırı davrandığı anlamına gelmez. Firma yanıtlarını ilgili firma ve şikâyet sayfalarından okuyabilirsin.</p></article>
    </section>
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/sikayet-yaz" className="rounded-xl bg-amber-300 px-5 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-200">✍️ Şikâyetini paylaş</Link><Link href="/haftalik" className="rounded-xl border border-indigo-200 px-5 py-3 text-sm font-bold text-indigo-800 hover:bg-indigo-50">Haftalık arşivi gör →</Link></div>
  </main>;
}
