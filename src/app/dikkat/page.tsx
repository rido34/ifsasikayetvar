import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { pageAlternates } from "@/config/site";
import { KIND_ICON, KIND_LABEL, SCAM_KINDS, STATUS_LABEL_SCAM, STATUS_PILL, classifyQuery, displayScam, isScamKind, maskScam } from "@/lib/scam";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; tur?: string }> }): Promise<Metadata> {
  const sp = await searchParams;
  if (sp.q) return { title: "Dikkat listesinde arama", robots: { index: false, follow: true } };
  return {
    title: "Dikkat Listesi: Şüpheli Numara, IBAN ve Hesaplar",
    description: "Kullanıcı bildirimlerine göre dolandırıcılıkla ilişkilendirilen telefon numaraları, IBAN'lar, web siteleri ve sosyal medya hesapları. Ödeme yapmadan önce numarayı, IBAN'ı veya bağlantıyı kontrol edin.",
    alternates: pageAlternates("/dikkat"),
  };
}

const PER = 30;

export default async function Dikkat({ searchParams }: { searchParams: Promise<{ q?: string; tur?: string; sayfa?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().slice(0, 200);
  const tur = isScamKind(sp.tur) ? sp.tur : "";
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const pub = { status: { in: ["REVIEW", "APPROVED"] } };
  const cq = q ? classifyQuery(q) : null;
  const hits = cq
    ? await db.scamEntry.findMany({ where: { ...pub, ...(cq.kind === "HANDLE" ? { kind: "SOCIAL", value: { endsWith: `:${cq.value}` } } : { kind: cq.kind, value: cq.value }) }, take: 10 })
    : [];
  const where = { ...pub, ...(tur ? { kind: tur } : {}) };
  const [list, total, counts] = await Promise.all([
    db.scamEntry.findMany({ where, orderBy: [{ updatedAt: "desc" }], skip: (page - 1) * PER, take: PER }),
    db.scamEntry.count({ where }),
    db.scamEntry.groupBy({ by: ["kind"], where: pub, _count: { _all: true } }),
  ]);
  const byKind = Object.fromEntries(counts.map((c) => [c.kind, c._count._all]));
  const pages = Math.max(1, Math.ceil(total / PER));

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-rose-500 to-orange-400 p-6 text-white shadow-lg">
        <h1 className="text-2xl font-extrabold sm:text-3xl">⚠️ Dikkat listesi</h1>
        <p className="mt-1 text-sm text-rose-50">Ödeme yapmadan önce kontrol et: kullanıcı bildirimlerine göre dolandırıcılıkla ilişkilendirilen numaralar, IBAN’lar, siteler ve hesaplar.</p>
        <form className="mt-4 flex gap-2" role="search" data-testid="scam-search">
          <input name="q" defaultValue={q} placeholder="Numara, IBAN, site veya @hesap yaz…" className="min-w-0 flex-1 rounded-xl bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none" aria-label="Dikkat listesinde ara" />
          <button className="rounded-xl bg-slate-900 px-4 text-sm font-bold">Kontrol et</button>
        </form>
      </section>

      {q && (
        <section className="card p-5" data-testid="scam-result">
          {!cq ? (
            <p className="text-sm text-slate-600">Bunu tanıyamadık. Telefon numarası (0532…), IBAN (TR…), web sitesi (ornek.com) ya da sosyal medya bağlantısı / @hesap yazın.</p>
          ) : hits.length ? (
            <div className="space-y-3">
              {hits.map((e) => (
                <div key={e.id} className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4" data-testid="scam-hit">
                  <div className="text-sm font-bold text-rose-800">⚠️ Bu kayıt Dikkat listesinde ({KIND_LABEL[e.kind as keyof typeof KIND_LABEL]})</div>
                  <div className="mt-1 break-all font-mono text-lg font-extrabold" data-testid="scam-hit-value">{displayScam(e.kind, e.value)}</div>
                  <div className="mt-1 text-sm text-rose-900">Kullanıcı bildirimlerine göre · {e.reportCount} onaylı bildirim · <span className="font-bold">{STATUS_LABEL_SCAM[e.status]}</span></div>
                  <Link href={`/dikkat/${e.id}`} className="mt-2 inline-block text-sm font-bold text-rose-800 underline">Ayrıntılar ve ilgili şikayetler →</Link>
                </div>
              ))}
            </div>
          ) : (
            <div data-testid="scam-noresult">
              <p className="font-semibold">“{q}” Dikkat listesinde yok.</p>
              <p className="mt-1 text-sm text-slate-600">Listede olmaması güvenli olduğu anlamına gelmez; yalnızca henüz onaylı bir kullanıcı bildirimi olmadığını gösterir. Ödeme yapmadan önce dikkatli olun.</p>
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/dikkat" className={`rounded-full px-3 py-1.5 font-semibold ring-1 ring-slate-200 ${!tur ? "bg-slate-900 text-white" : "bg-white"}`}>Tümü</Link>
        {SCAM_KINDS.map((k) => <Link key={k} href={`/dikkat?tur=${k}`} className={`rounded-full px-3 py-1.5 font-semibold ring-1 ring-slate-200 ${tur === k ? "bg-slate-900 text-white" : "bg-white"}`}>{KIND_ICON[k]} {KIND_LABEL[k]} <span className="opacity-70">{byKind[k] ?? 0}</span></Link>)}
        <Link href="/dikkat/bildir" className="ml-auto rounded-full bg-rose-600 px-4 py-1.5 font-bold text-white" data-testid="scam-report-link">+ Bildir</Link>
      </div>

      <section className="card divide-y divide-slate-100" data-testid="scam-list">
        {list.map((e) => (
          <Link key={e.id} href={`/dikkat/${e.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-slate-50" data-testid="scam-item">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl" aria-hidden>{KIND_ICON[e.kind as keyof typeof KIND_ICON]}</span>
            <div className="min-w-0 flex-1">
              <div className="break-all font-mono font-bold" data-testid="scam-item-value">{maskScam(e.kind, e.value)}</div>
              <div className="text-xs text-slate-500">{KIND_LABEL[e.kind as keyof typeof KIND_LABEL]} · kullanıcı bildirimlerine göre · {e.reportCount} bildirim</div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${STATUS_PILL[e.status]}`}>{STATUS_LABEL_SCAM[e.status]}</span>
          </Link>
        ))}
        {!list.length && (
          <>
          <div className="p-6 text-center text-sm text-slate-500" data-testid="scam-empty">
            <div className="text-3xl">🛡️</div>
            <p className="mt-2 font-semibold text-slate-700">Henüz doğrulanmış bir uyarı kaydı yok</p>
            <p className="mt-1">Yeni bildirimler incelendikten sonra bu listede yayımlanır. Bir numaranın veya IBAN’ın burada bulunmaması güvenli olduğunu göstermez.</p>
            <Link href="/dikkat/bildir" className="mt-3 inline-flex rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white">İlk bildirimi gönder</Link>
          </div>
          <div className="border-t border-slate-100 p-4 sm:p-5" aria-label="Genel güvenlik örnekleri">
            <h2 className="font-extrabold text-slate-900">Örnek risk işaretleri</h2>
            <p className="mt-1 text-xs text-slate-500">Aşağıdakiler bilgilendirme amaçlı genel örneklerdir; belirli bir kişi, telefon numarası veya IBAN hakkında kayıt ya da suçlama değildir.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <article className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-sm font-bold text-amber-900">⚠️ Alıcı bilgisi uyuşmuyor</p>
                <p className="mt-1 text-xs leading-5 text-amber-900/80">Ödeme alıcısının adı, anlaştığınız kişi veya işletmeyle eşleşmiyorsa işlemi durdurup bağımsız kanaldan doğrulayın.</p>
              </article>
              <article className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                <p className="text-sm font-bold text-rose-900">⏱️ Acele ödeme baskısı</p>
                <p className="mt-1 text-xs leading-5 text-rose-900/80">Hemen kapora ya da ön ödeme isteniyorsa sözleşmeyi, işletme bilgilerini ve iade koşullarını kontrol edin.</p>
              </article>
              <article className="rounded-xl border border-sky-200 bg-sky-50 p-3">
                <p className="text-sm font-bold text-sky-900">🔐 Kod veya bağlantı talebi</p>
                <p className="mt-1 text-xs leading-5 text-sky-900/80">SMS doğrulama kodunu kimseyle paylaşmayın; şüpheli bağlantıları açmak yerine resmî siteye kendiniz gidin.</p>
              </article>
            </div>
          </div>
          </>
        )}
      </section>
      {pages > 1 && <div className="flex justify-center gap-2">{Array.from({ length: pages }, (_, i) => i + 1).map((n) => <Link key={n} href={`/dikkat?${new URLSearchParams({ ...(tur && { tur }), sayfa: String(n) })}`} className={`rounded-lg px-3 py-1.5 text-sm ${n === page ? "bg-slate-900 text-white" : "bg-white ring-1 ring-slate-200"}`}>{n}</Link>)}</div>}

      <section className="rounded-2xl bg-slate-100 p-4 text-xs leading-relaxed text-slate-600" data-testid="scam-disclaimer">
        <p><b>Önemli:</b> Bu liste kullanıcı bildirimlerine ve sitede yayınlanmış şikayetlere dayanır; İfşa Şikayetvar’ın kesin bir tespiti, suçlaması veya hukuki bir yargısı değildir. Her kayıt yayından önce moderatör tarafından incelenir. “İnceleniyor” etiketli kayıtlar hakkında inceleme veya itiraz süreci devam etmektedir. Telefon numaraları ve IBAN’lar listede kısmen gizlenir; tamamı yalnızca birebir arandığında gösterilir.</p>
        <p className="mt-2">Bir kayıt size aitse ve hatalı olduğunu düşünüyorsanız kaydın sayfasındaki <b>itiraz / kaldırma talebi</b> formunu kullanın ya da <Link href="/icerik-kaldirma" className="underline">içerik kaldırma talebi</Link> gönderin.</p>
      </section>
    </div>
  );
}
