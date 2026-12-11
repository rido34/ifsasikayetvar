import Link from "next/link";
import { homeData, nabizData, showcaseCompanies } from "@/lib/rawdb";
import CompanyAvatar from "@/components/CompanyAvatar";
import { excerpt, timeAgo } from "@/lib/util";
import NabizProvider from "@/components/nabiz/NabizProvider";
import { PulseBoard, FeedsSection, RankingsSection } from "@/components/nabiz/Sections";
import Carousel from "@/components/nabiz/Carousel";
import RotatingWord from "@/components/nabiz/RotatingWord";
import HeroSparks from "@/components/nabiz/HeroSparks";
import SearchBox from "@/components/SearchBox";
import MeTooButton from "@/components/MeTooButton";
import ComplaintCard from "@/components/ComplaintCard";
import { meTooViewer } from "@/lib/metoo-query";
import JsonLd from "@/components/JsonLd";
import { SITE_NAME, SITE_TAGLINE, SOCIAL_LINKS, appUrl } from "@/config/site";
import { HOME_CATEGORY_LIMIT } from "@/lib/categories";
import AdSlot from "@/components/AdSlot";
import GlobalAdRails from "@/components/GlobalAdRails";
import TvShowcase from "@/components/TvShowcase";
import GundemTeaser from "@/components/GundemTeaser";
import SocialLinks from "@/components/SocialLinks";
import HomeFilmCarousel from "@/components/HomeFilmCarousel";
import { getFilmCatalog } from "@/lib/film-catalog";

export const dynamic = "force-dynamic";
export const metadata = {
  title: { absolute: `${SITE_NAME} | Şikayet Sitesi, Firma Şikayetleri ve Tüketici Deneyimleri` },
  description: "İFŞA Şikayetvar’da firma şikayetlerini paylaş, müşteri deneyimlerini incele, firma yanıtlarını ve çözülen şikayetleri takip et. Şikayet sitesi ve tüketici platformu.",
};

const HERO_WORDS = ["yaz.", "anlat.", "haykır.", "paylaş."];
const SEARCH_EXAMPLES = ["Kargom gelmedi", "Param iade edilmedi", "Aboneliğimi iptal edemiyorum", "Telefonum arızalı geldi", "Firma adı yaz"];
const ACCENTS = ["from-amber-400 to-orange-400", "from-teal-400 to-emerald-400", "from-indigo-400 to-violet-500", "from-rose-400 to-pink-500", "from-sky-400 to-cyan-400"];

export default async function Home() {
  const [{ featured, popular, categories, companies }, nabiz, showcase, filmCatalog] = await Promise.all([homeData(), nabizData(20), showcaseCompanies(8).catch(() => []), getFilmCatalog()]);
  const latestFilms = filmCatalog.filter((film) => film.active !== false).sort((a, b) => (b.addedAt ? Date.parse(b.addedAt) : 0) - (a.addedAt ? Date.parse(a.addedAt) : 0)).slice(0, 5);
  const { user, mine } = await meTooViewer([...featured, ...popular].map((c) => c.id));
  return (
    <NabizProvider initial={nabiz} interval={15000} limit={20}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": `${appUrl()}/#org`, name: SITE_NAME, alternateName: ["İfşa Şikayet Var", "ifsasikayetvar"], url: appUrl(), logo: `${appUrl()}/logo.svg`, description: "Tüketici şikayetlerini, firma yanıtlarını ve müşteri deneyimlerini paylaşma platformu.", slogan: SITE_TAGLINE, sameAs: SOCIAL_LINKS.map((l) => l.href) },
            {
              "@type": "WebSite", "@id": `${appUrl()}/#site`, name: SITE_NAME, url: appUrl(), inLanguage: "tr-TR", publisher: { "@id": `${appUrl()}/#org` },
              potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${appUrl()}/sikayetler?q={search_term_string}` }, "query-input": "required name=search_term_string" },
            },
          ],
        }}
      />
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1d1745] via-[#2a1f6b] to-[#14586b] pb-24 pt-10 text-white md:pb-28 md:pt-14">
        <HeroSparks />
        <div className="hero-blob pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-rose-500/25 blur-3xl" />
        <div className="hero-blob2 pointer-events-none absolute -right-20 top-6 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-200 ring-1 ring-white/15">✨ Herkes yazar, firmalar cevaplar</span>
            <h1 className="mt-4 text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
              Susma, <span className="bg-gradient-to-r from-amber-300 to-rose-300 bg-clip-text text-transparent"><RotatingWord words={HERO_WORDS} /></span><br />Cevabı <span className="bg-gradient-to-r from-teal-200 to-sky-300 bg-clip-text text-transparent">birlikte</span> bekleyelim.
            </h1>
            <p className="mt-4 max-w-md text-indigo-100/90 md:text-lg">Yaşadığın sorunu anlat, firmaya ulaşsın, çözülünce herkes görsün.</p>
            <div className="mt-7 max-w-xl">
              <SearchBox
                formClassName="flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-2xl shadow-indigo-950/40"
                inputClassName="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-400"
                placeholder="Firma ya da sorun ara…"
                placeholders={SEARCH_EXAMPLES}
                leading={<span aria-hidden className="text-lg">🔎</span>}
              >
                <button className="rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110">Ara</button>
              </SearchBox>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href="/sikayet-yaz" className="hero-cta inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-3 text-sm font-extrabold text-slate-900">✍️ Şikayet yaz</Link>
              <Link href="/canli" className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/10">▶ Canlı izle</Link>
              <Link href="/tv/film-izle" aria-label="İFŞA TV film kataloğunu aç" className="inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 px-5 py-3 text-sm font-black text-slate-950 shadow-[0_0_14px_rgba(251,146,60,.55),0_0_30px_rgba(244,63,94,.28)] ring-1 ring-white/30 transition hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_0_20px_rgba(251,146,60,.75),0_0_38px_rgba(244,63,94,.4)]">
                🎬 Film İzle
              </Link>
            </div>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-md md:max-w-none">
            <Link href="/tv/film-izle" aria-label="İFŞA TV film kataloğunu keşfet" className="group relative mx-auto flex min-h-[230px] w-full max-w-sm items-center justify-center overflow-hidden rounded-[2rem] border border-rose-300/30 bg-[radial-gradient(ellipse_at_50%_45%,rgba(244,63,94,.34),transparent_55%),linear-gradient(145deg,#160d2d,#090b20_65%,#32102a)] p-5 shadow-[0_20px_70px_rgba(3,7,18,.5)] ring-1 ring-white/10 transition hover:-translate-y-1 sm:min-h-[290px]">
              <span className="absolute -left-10 top-0 h-44 w-44 rounded-full bg-fuchsia-500/20 blur-3xl" />
              <span className="absolute -right-10 bottom-0 h-44 w-44 rounded-full bg-amber-400/20 blur-3xl" />
              <div className="relative z-10 flex w-full flex-col items-center text-center">
                <span className="text-5xl drop-shadow-[0_8px_18px_rgba(0,0,0,.65)] sm:text-6xl">🎬 🍿</span>
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-rose-300/50 bg-black/55 px-5 py-3 shadow-[0_0_28px_rgba(244,63,94,.25)] backdrop-blur">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/ifsa-tv-logo.svg" alt="İFŞA TV" className="h-14 w-14 rounded-xl object-cover sm:h-16 sm:w-16" />
                  <span className="text-left"><span className="block text-[10px] font-black tracking-[.3em] text-rose-200">İFŞA ŞİKAYETVAR</span><span className="block text-2xl font-black text-white sm:text-3xl">İFŞA TV</span><span className="block text-xs font-semibold text-indigo-100">Sinema şimdi başlıyor</span></span>
                </div>
                <span className="mt-4 rounded-full border-2 border-amber-200 bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 px-7 py-2.5 text-lg font-black italic text-slate-950 shadow-[0_0_18px_rgba(251,146,60,.7),0_0_38px_rgba(244,63,94,.35)] transition group-hover:scale-105">Film İzle ↗</span>
              </div>
              <span className="absolute inset-3 rounded-[1.5rem] border border-white/10" />
            </Link>
          </div>
        </div>
      </section>

      <HomeFilmCarousel films={latestFilms} />
      <PulseBoard />
      <TvShowcase />
      <GlobalAdRails />
      <AdSlot slot="home-top" />

      {featured.length > 0 && (
        <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="one-cikan-sikayet" data-testid="featured-section">
          <h2 id="one-cikan-sikayet" className="mb-3 text-xl font-black">⭐ Öne çıkan ve tanıtımdaki şikayetler</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {featured.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.user.id, loggedIn: !!user }} />)}
          </div>
          <p className="mt-2 text-xs text-slate-400">Doğrulanmış üyelerin 3 günlüğüne öne çıkardığı şikayetler.</p>
        </section>
      )}

      {popular.length > 0 && (
      <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="one-cikanlar">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="one-cikanlar" className="text-xl font-black">⚡ En çok okunanlar</h2>
          <Link href="/sikayetler" className="text-sm font-bold text-indigo-700 hover:underline">Tümünü gör →</Link>
        </div>
        <Carousel>
            {popular.map((c, i) => (
              <div key={c.id} className="card group w-[78%] shrink-0 snap-start overflow-hidden transition hover:-translate-y-1 hover:shadow-lg sm:w-80" data-testid="carousel-card">
                <Link href={`/sikayet/${c.id}`}>
                  <span className={`block h-2 bg-gradient-to-r ${ACCENTS[i % ACCENTS.length]}`} />
                  <div className="p-4 pb-2">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="truncate rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-700">{c.company.name}</span>
                      {c.isSample && <span className="text-[10px] font-semibold text-slate-500">Temsili örnek · Yapay zekâ içeriği</span>}
                      {c.resolved && <span className="ml-auto shrink-0 rounded-full bg-teal-100 px-2 py-1 font-bold text-teal-800">✓ Çözüldü</span>}
                    </div>
                    <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug group-hover:text-indigo-700">{c.title}</h3>
                    <p className="mt-1.5 line-clamp-3 text-sm text-slate-600">{excerpt(c.body, 120)}</p>
                    {c.isSample && <p className="mt-1 text-[10px] text-slate-400">Yapay zekâ tarafından oluşturulmuş temsili içeriktir; gerçek tüketici deneyimi değildir.</p>}
                    <div className="mt-3 text-xs text-slate-400">{timeAgo(c.createdAt)} · 👁 {c.views} · 💬 {c._count.comments}</div>
                  </div>
                </Link>
                <div className="px-4 pb-4">
                  <MeTooButton id={c.id} initial={{ count: c.meTooCount, mine: mine.has(c.id) }} loggedIn={!!user} isAuthor={user?.id === c.user.id} size="sm" />
                </div>
              </div>
            ))}
          </Carousel>
      </section>
      )}
      <GundemTeaser />
      <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="sosyal-medyalarimiz">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#17132e] via-[#28205c] to-[#14586b] p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-fuchsia-400/20 blur-3xl" />
          <div className="relative">
            <p className="text-xs font-extrabold uppercase tracking-[.22em] text-amber-300">Bizi takip et, gündemden haberdar ol</p>
            <h2 id="sosyal-medyalarimiz" className="mt-2 text-2xl font-black sm:text-3xl">Sosyal medyalarımız</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">Güncel paylaşımlar, tüketici uyarıları, duyurular ve topluluk sohbetleri için resmî hesaplarımıza katıl.</p>
            <SocialLinks className="mt-6 flex-wrap gap-2" showLabels />
            <div className="mt-6 flex flex-wrap gap-3 border-t border-white/15 pt-5">
              <a href="https://www.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-indigo-950 transition hover:bg-indigo-50">🌐 Ana web sitemiz <span aria-hidden>↗</span></a>
              <a href="https://blog.ifsasikayetvar.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10">📰 Blog yazılarımız <span aria-hidden>↗</span></a>
            </div>
          </div>
        </div>
      </section>
      <FeedsSection />
      <RankingsSection />
      <AdSlot slot="home-middle" />

      <div className="mx-auto max-w-6xl px-4">
        <section className="mt-10">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-black">Kategoriler</h2>
            <Link href="/kategoriler" className="text-sm font-bold text-indigo-700 hover:underline">Tüm kategoriler →</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {categories.slice(0, HOME_CATEGORY_LIMIT).map((c) => (
              <Link key={c.id} href={`/sikayetler?kategori=${c.slug}`} className="card flex items-center gap-3 p-3.5 hover:border-indigo-400">
                <span className="text-2xl">{c.icon}</span>
                <span>
                  <span className="block text-sm font-semibold leading-snug">{c.name}</span>
                  <span className="text-xs text-slate-400">{c.count} şikayet</span>
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-4 text-center">
            <Link href="/kategoriler" className="inline-flex items-center rounded-full px-5 py-2.5 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50">Tüm kategoriler ({categories.length})</Link>
          </div>
        </section>

        {showcase.length > 0 && (
          <section className="mt-10" aria-labelledby="guvenilir-firmalar" data-testid="trusted-firms">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 id="guvenilir-firmalar" className="text-xl font-black">Güvenilir firmalar</h2>
              <Link href="/paketler" className="text-sm font-bold text-indigo-700 hover:underline">Firmanız da burada olsun →</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {showcase.map((f) => (
                <Link key={f.id} href={`/firma/${f.slug}`} className="card flex min-w-0 items-center gap-3 border-fuchsia-200 p-3.5 hover:border-fuchsia-400" data-testid="trusted-firm">
                  <CompanyAvatar name={f.name} logoKey={f.logoKey} />
                  <span className="min-w-0"><span className="block truncate text-sm font-bold">{f.name}</span><span className="text-xs text-slate-400">{f.total} şikayet · Kurumsal paket</span></span>
                </Link>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Bu bölüm, Kurumsal firma paketi olan firmaların ücretli vitrinidir. Firma karnesini, şikayetleri ve sıralamaları etkilemez.</p>
          </section>
        )}

        <AdSlot slot="home-bottom" />
      <section className="mx-auto my-10 max-w-6xl px-4"><div className="flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-extrabold uppercase tracking-widest text-indigo-700">Markanızı tanıtın</p><h2 className="mt-1 text-lg font-black text-slate-900">İFŞA Şikayetvar’da reklam alanınızı ayırtın.</h2><p className="mt-1 text-sm text-slate-600">Sponsorlu banner seçeneklerini inceleyin.</p></div><Link href="/reklam-verin" className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-950 px-5 py-3 text-sm font-extrabold text-white">Reklam verin ↗</Link></div></section>
        <section className="mt-10 pb-4">
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-xl font-black">Firmalar</h2>
            <Link href="/firmalar" className="text-sm font-bold text-indigo-700 hover:underline">Tümü →</Link>
          </div>
          {companies.length ? (
            <div className="card grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0">
              {companies.map((f) => (
                <Link key={f.id} href={`/firma/${f.slug}`} className="flex items-center justify-between border-slate-100 p-3.5 text-sm hover:bg-slate-50 sm:border-b">
                  <span className="font-semibold">{f.name} {f.claimed && <span title="Onaylı firma hesabı" className="text-teal-600">✔</span>}</span>
                  <span className="text-xs text-slate-400">{f.count} şikayet</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-sm text-slate-600">Firmalar, şikayet yazıldıkça burada listelenecek.</p>
          )}
        </section>
      </div>
      <section className="mx-auto mt-12 max-w-6xl px-4" aria-labelledby="ifsa-seo-baslik">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">İFŞA Şikayetvar</p>
          <h2 id="ifsa-seo-baslik" className="mt-2 text-2xl font-black text-slate-900">İFŞA Şikayetvar – Firma şikayetlerini paylaş, yanıtları takip et</h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
            İFŞA Şikayetvar, tüketicilerin alışveriş ve hizmet deneyimlerini paylaşabildiği çevrim içi bir şikayet platformudur.
            Kargo, e-ticaret, bankacılık, telekomünikasyon, abonelik, ulaşım ve farklı sektörlerde yaşadığın müşteri sorunlarını
            ilgili firma ve kategori altında anlatabilirsin. Yayınlanan firma şikayetlerini inceleyebilir, şirketlerin verdiği
            yanıtları okuyabilir ve kullanıcıların çözüldü olarak işaretlediği şikayetleri takip edebilirsin.
          </p>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-600">
            Bir firma hakkında şikayet arıyorsan İFŞA Şikayetvar firma rehberini ve şikayet arama sayfasını kullan.
            Amacımız; tüketici deneyimlerinin görünür olmasına, firmalarla iletişimin kolaylaşmasına ve çözüm süreçlerinin
            şeffaf biçimde takip edilmesine yardımcı olmaktır.
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold">
            <Link href="/sikayetler" className="text-indigo-700 hover:underline">Firma şikayetlerini incele →</Link>
            <Link href="/firmalar" className="text-indigo-700 hover:underline">Firma rehberine git →</Link>
            <Link href="/sikayet-yaz" className="text-indigo-700 hover:underline">Şikayetini paylaş →</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto mt-12 max-w-6xl px-4 pb-10" aria-labelledby="sss-baslik" data-testid="home-faq">
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-600">Yardım ve bilgilendirme</p>
          <h2 id="sss-baslik" className="mt-1 text-2xl font-black text-slate-900">İFŞA Şikayetvar nasıl çalışır?</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div><h3 className="font-extrabold text-slate-900">Şikâyetimi nasıl paylaşabilirim?</h3><p className="mt-1 text-sm leading-6 text-slate-600">Şikâyet yazma sayfasından yaşadığın deneyimi, ilgili firma ve konu bilgileriyle paylaşabilirsin. Kişisel ve hassas bilgilerini yayımlamadan önce mutlaka kontrol et.</p></div>
            <div><h3 className="font-extrabold text-slate-900">Firmalar yanıt verebilir mi?</h3><p className="mt-1 text-sm leading-6 text-slate-600">Platformdaki firma hesapları, kendileriyle ilgili bildirimlere yanıt verebilir. Yanıtları ilgili şikâyet sayfasından takip edebilirsin.</p></div>
            <div><h3 className="font-extrabold text-slate-900">Bir şikâyetin çözülmesi ne anlama gelir?</h3><p className="mt-1 text-sm leading-6 text-slate-600">Çözüm durumu, kullanıcı tarafından bildirilen deneyim durumunu ifade eder; tek başına resmî karar veya bağımsız doğrulama anlamına gelmez.</p></div>
            <div><h3 className="font-extrabold text-slate-900">Firma bilgilerini nereden bulabilirim?</h3><p className="mt-1 text-sm leading-6 text-slate-600">Firma rehberinden şirket profillerine ulaşabilir, yayımlanmış bildirimleri ve firma yanıtlarını inceleyebilirsin.</p></div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-200 pt-5 text-sm font-bold">
            <Link href="/yardim" className="text-indigo-700 hover:underline">Sıkça sorulan sorular →</Link>
            <Link href="/iletisim" className="text-indigo-700 hover:underline">İletişim →</Link>
            <Link href="/kategoriler" className="text-indigo-700 hover:underline">Şikâyet kategorileri →</Link>
          </div>
        </div>
      </section>
    </NabizProvider>
  );
}
