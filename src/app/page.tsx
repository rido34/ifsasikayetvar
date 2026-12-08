import Link from "next/link";
import { homeData, nabizData, showcaseCompanies } from "@/lib/rawdb";
import CompanyAvatar from "@/components/CompanyAvatar";
import { excerpt, timeAgo } from "@/lib/util";
import NabizProvider from "@/components/nabiz/NabizProvider";
import { TopStrip, PulseBoard, FeedsSection, RankingsSection } from "@/components/nabiz/Sections";
import Carousel from "@/components/nabiz/Carousel";
import RotatingWord from "@/components/nabiz/RotatingWord";
import HeroSparks from "@/components/nabiz/HeroSparks";
import HeroLive from "@/components/nabiz/HeroLive";
import SearchBox from "@/components/SearchBox";
import MeTooButton from "@/components/MeTooButton";
import ComplaintCard from "@/components/ComplaintCard";
import { meTooViewer } from "@/lib/metoo-query";
import JsonLd from "@/components/JsonLd";
import { SITE_NAME, SITE_TAGLINE, SOCIAL_LINKS, appUrl } from "@/config/site";
import { HOME_CATEGORY_LIMIT } from "@/lib/categories";
import ConsumerAgenda from "@/components/ConsumerAgenda";
import TvShowcase from "@/components/TvShowcase";
import AdSlot from "@/components/AdSlot";

export const dynamic = "force-dynamic";
export const metadata = {
  title: { absolute: `${SITE_NAME} | Firma Şikayetleri, Dolandırıcılık ve Mağduriyet Bildirimleri` },
  description: "Firma şikayetini yaz, dolandırıcılık ve mağduriyet deneyimini paylaş. Firmaların cevaplarını, çözülen şikayetleri ve firma sıralamalarını takip et. Üyelik ücretsiz.",
};

const HERO_WORDS = ["yaz.", "anlat.", "haykır.", "paylaş."];
const SEARCH_EXAMPLES = ["Kargom gelmedi", "Param iade edilmedi", "Aboneliğimi iptal edemiyorum", "Telefonum arızalı geldi", "Firma adı yaz"];
const ACCENTS = ["from-amber-400 to-orange-400", "from-teal-400 to-emerald-400", "from-indigo-400 to-violet-500", "from-rose-400 to-pink-500", "from-sky-400 to-cyan-400"];

export default async function Home() {
  const [{ featured, popular, categories, companies }, nabiz, showcase] = await Promise.all([homeData(), nabizData(8), showcaseCompanies(8).catch(() => [])]);
  const { user, mine } = await meTooViewer([...featured, ...popular].map((c) => c.id));
  // Hero kategori çipleri: gerçek kategoriler, şikayeti çok olandan başlayarak (eşitlikte yönetimdeki sıra).
  const heroCats = [...categories].sort((a, b) => b.count - a.count || a.sortOrder - b.sortOrder).slice(0, 16).map((c) => ({ name: c.name, slug: c.slug, icon: c.icon, count: c.count }));
  return (
    <NabizProvider initial={nabiz} interval={25000} limit={8}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": `${appUrl()}/#org`, name: SITE_NAME, url: appUrl(), logo: `${appUrl()}/logo.svg`, description: SITE_TAGLINE, sameAs: SOCIAL_LINKS.map((l) => l.href) },
            {
              "@type": "WebSite", "@id": `${appUrl()}/#site`, name: SITE_NAME, url: appUrl(), inLanguage: "tr-TR", publisher: { "@id": `${appUrl()}/#org` },
              potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${appUrl()}/sikayetler?q={search_term_string}` }, "query-input": "required name=search_term_string" },
            },
          ],
        }}
      />
      <TopStrip />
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
            </div>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-md md:max-w-none"><HeroLive categories={heroCats} /></div>
        </div>
      </section>

      <PulseBoard />
      <ConsumerAgenda />
      <AdSlot slot="home-top" />
      <TvShowcase />
      <AdSlot slot="home-middle" />

      <section className="mx-auto mt-8 max-w-6xl px-4" aria-labelledby="home-shortcuts" data-testid="home-shortcuts">
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Hızlı erişim</p>
          <h2 id="home-shortcuts" className="mt-1 text-xl font-black">İhtiyacın olan yere tek dokunuşla ulaş</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/sikayet-yaz" className="card group flex items-start gap-3 border-amber-200 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-2xl">✍️</span>
            <span><span className="block font-extrabold group-hover:text-indigo-700">Şikayetini paylaş</span><span className="mt-1 block text-xs text-slate-500">Yaşadığın sorunu firmaya ilet.</span></span>
          </Link>
          <Link href="/profil#sikayetlerim" className="card group flex items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-100 text-2xl">📋</span>
            <span><span className="block font-extrabold group-hover:text-indigo-700">Şikayetlerimi takip et</span><span className="mt-1 block text-xs text-slate-500">Durumu ve firma yanıtlarını görüntüle.</span></span>
          </Link>
          <Link href="/sikayetler?durum=cozuldu" className="card group flex items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-2xl">✓</span>
            <span><span className="block font-extrabold group-hover:text-indigo-700">Çözülen şikayetler</span><span className="mt-1 block text-xs text-slate-500">Sonuçlanan kullanıcı deneyimlerini incele.</span></span>
          </Link>
          <Link href="/kategoriler" className="card group flex items-start gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-100 text-2xl">🧭</span>
            <span><span className="block font-extrabold group-hover:text-indigo-700">Kategori keşfet</span><span className="mt-1 block text-xs text-slate-500">Sorununu doğru kategoride bul.</span></span>
          </Link>
        </div>
      </section>


      <section className="mx-auto mt-12 max-w-6xl px-4" aria-labelledby="kesfet-baslik" data-testid="home-discovery">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-extrabold uppercase tracking-widest text-rose-600">Tüketici için keşif merkezi</p><h2 id="kesfet-baslik" className="mt-1 text-2xl font-black tracking-tight">Sorununu bul, doğru yere ulaş</h2><p className="mt-1 max-w-2xl text-sm text-slate-600">Şikâyetleri konusuna göre incele, firma geçmişini araştır ve benzer deneyimleri keşfet.</p></div>
          <Link href="/kategoriler" className="text-sm font-bold text-indigo-700 hover:underline">Tüm kategoriler →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {heroCats.slice(0, 8).map((c) => (
            <Link key={c.slug} href={`/sikayetler?kategori=${c.slug}`} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-2xl">{c.icon}</span>
              <span className="min-w-0 flex-1"><span className="block font-extrabold text-slate-900 group-hover:text-indigo-700">{c.name}</span><span className="text-xs text-slate-500">{c.count} şikâyet</span></span>
              <span className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-6xl px-4" aria-labelledby="platform-rehberi">
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/sikayet-yaz" className="group rounded-3xl bg-gradient-to-br from-[#21194e] to-[#49318b] p-6 text-white shadow-lg transition hover:-translate-y-1">
            <span className="text-3xl">✍️</span><h2 className="mt-4 text-lg font-black">Deneyimini paylaş</h2><p className="mt-2 text-sm leading-6 text-indigo-100">Yaşadığın tüketici sorununu açık ve belgeli biçimde anlat. İlgili firma yanıt verebilsin.</p><span className="mt-4 inline-block text-sm font-extrabold text-amber-300">Şikâyet yaz →</span>
          </Link>
          <Link href="/firmalar" className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300">
            <span className="text-3xl">🏢</span><h2 className="mt-4 text-lg font-black text-slate-900">Firma geçmişini incele</h2><p className="mt-2 text-sm leading-6 text-slate-600">Firma profillerini, kullanıcı bildirimlerini ve varsa firma yanıtlarını karşılaştır.</p><span className="mt-4 inline-block text-sm font-extrabold text-indigo-700">Firma rehberine git →</span>
          </Link>
          <Link href="/sikayetler?durum=cozuldu" className="group rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm transition hover:-translate-y-1">
            <span className="text-3xl">🌱</span><h2 className="mt-4 text-lg font-black text-slate-900">Çözümleri keşfet</h2><p className="mt-2 text-sm leading-6 text-slate-600">Çözüldü olarak işaretlenen deneyimleri incele ve benzer durumlarda neler yaşandığını gör.</p><span className="mt-4 inline-block text-sm font-extrabold text-emerald-800">Çözülenleri gör →</span>
          </Link>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="one-cikan-sikayet" data-testid="featured-section">
          <h2 id="one-cikan-sikayet" className="mb-3 text-xl font-black">⭐ Öne çıkan şikayetler</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {featured.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.user.id, loggedIn: !!user }} />)}
          </div>
          <p className="mt-2 text-xs text-slate-400">Doğrulanmış üyelerin 3 günlüğüne öne çıkardığı şikayetler.</p>
        </section>
      )}

      <section className="mx-auto mt-10 max-w-6xl px-4" aria-labelledby="one-cikanlar">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="one-cikanlar" className="text-xl font-black">⚡ En çok okunanlar</h2>
          <Link href="/sikayetler" className="text-sm font-bold text-indigo-700 hover:underline">Tümünü gör →</Link>
        </div>
        {popular.length ? (
          <Carousel>
            {popular.map((c, i) => (
              <div key={c.id} className="card group w-[78%] shrink-0 snap-start overflow-hidden transition hover:-translate-y-1 hover:shadow-lg sm:w-80" data-testid="carousel-card">
                <Link href={`/sikayet/${c.id}`}>
                  <span className={`block h-2 bg-gradient-to-r ${ACCENTS[i % ACCENTS.length]}`} />
                  <div className="p-4 pb-2">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="truncate rounded-full bg-slate-100 px-2.5 py-1 font-bold text-slate-700">{c.company.name}</span>
                      {c.resolved && <span className="ml-auto shrink-0 rounded-full bg-teal-100 px-2 py-1 font-bold text-teal-800">✓ Çözüldü</span>}
                    </div>
                    <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug group-hover:text-indigo-700">{c.title}</h3>
                    <p className="mt-1.5 line-clamp-3 text-sm text-slate-600">{excerpt(c.body, 120)}</p>
                    <div className="mt-3 text-xs text-slate-400">{timeAgo(c.createdAt)} · 👁 {c.views} · 💬 {c._count.comments}</div>
                  </div>
                </Link>
                <div className="px-4 pb-4">
                  <MeTooButton id={c.id} initial={{ count: c.meTooCount, mine: mine.has(c.id) }} loggedIn={!!user} isAuthor={user?.id === c.user.id} size="sm" />
                </div>
              </div>
            ))}
          </Carousel>
        ) : (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white/70 p-8 text-center">
            <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-indigo-100 text-2xl">🧭</div>
            <p className="font-extrabold">Vitrin şimdilik boş</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">En çok okunan şikayetler burada yatay bir şeritte görünecek.</p>
            <Link href="/sikayet-yaz" className="mt-4 inline-block rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">İlk şikayeti yaz</Link>
          </div>
        )}
      </section>

      <FeedsSection />
      <RankingsSection />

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
      <AdSlot slot="home-footer" />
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
