import Link from "next/link";
import { pageAlternates } from "@/config/site";
import type { Metadata } from "next";
import { normalizeTr } from "@/lib/search";
import { companiesList } from "@/lib/rawdb";
import CompanyAvatar from "@/components/CompanyAvatar";
import EmptyState from "@/components/EmptyState";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string; sayfa?: string }> }): Promise<Metadata> {
  const { q = "", sayfa } = await searchParams;
  const page = Math.max(1, Number(sayfa) || 1);
  if (q.trim()) return { title: `"${q.trim()}" firma şikayetleri`, robots: { index: false, follow: true } };
  return {
    title: `Firma Şikayetleri ve Firma Listesi${page > 1 ? ` - Sayfa ${page}` : ""}`,
    description: "Şikayet edilen firmaların listesi: firma şikayet sayısı, cevaplama oranı, çözülen şikayetler ve müşteri memnuniyet puanı.",
    alternates: pageAlternates(page > 1 ? `/firmalar?sayfa=${page}` : "/firmalar"),
  };
}
const PER = 24;

export default async function Companies({ searchParams }: { searchParams: Promise<{ q?: string; sayfa?: string }> }) {
  const { q = "", sayfa } = await searchParams;
  const page = Math.max(1, Number(sayfa) || 1);
  const qn = normalizeTr(q);
  const { items, total, all } = await companiesList(qn, page, PER);
  const pages = Math.max(1, Math.ceil(total / PER));
  const href = (n: number) => `/firmalar?${new URLSearchParams({ ...(q && { q }), sayfa: String(n) })}`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Firma Rehberi ve Şikayetleri</h1>
        <Link href="/siralamalar" className="text-sm font-bold text-brand-700 hover:underline">🏆 Sıralamaları gör →</Link>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Firma rehberinden şirket profillerini bulun; yayınlanmış firma şikayetlerini, yanıtları ve kullanıcıların bildirdiği çözüm durumlarını inceleyin.</p>
      <form className="mt-4 flex max-w-md gap-2">
        <input name="q" defaultValue={q} placeholder="Firma ara…" className="input" aria-label="Firma ara" />
        <button className="btn-primary">Ara</button>
      </form>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((f) => (
          <Link key={f.id} href={`/firma/${f.slug}`} className="card p-5 hover:border-brand-500" data-testid="company-card">
            <div className="flex items-center gap-3">
              <CompanyAvatar name={f.name} logoKey={f.logoKey} />
              <div className="min-w-0">
                <div className="truncate font-bold">{f.name} {f.claimed && <span className="text-brand-600" title="Onaylı firma hesabı">✔</span>}</div>
                {f.top && <span className="mt-0.5 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-800" data-testid="top-badge" title="Ücretli firma paketi: listelerde üst sırada gösterilir; puanı etkilemez">Öne çıkan</span>}
                <div className="text-xs text-slate-400">{f.total} şikayet</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-slate-50 p-2"><b className="block text-base">{f.total ? Math.round((f.answered / f.total) * 100) : 0}%</b>Cevaplama</div>
              <div className="rounded-lg bg-slate-50 p-2"><b className="block text-base">{f.resolved}</b>Çözülen</div>
              <div className="rounded-lg bg-slate-50 p-2" title={f.rated ? `${f.rated} değerlendirme` : "Henüz puan verilmedi"}>
                <b className="block text-base">{f.avgRating != null ? <><span className="text-amber-500">★</span> {f.avgRating.toFixed(1)}</> : "-"}</b>Memnuniyet
              </div>
            </div>
          </Link>
        ))}
      </div>
      {!items.length && (
        <div className="mt-6">
          {q ? (
            <EmptyState icon="🏢" title={`"${q}" adında firma bulunamadı`} secondary={{ href: "/firmalar", label: "Tüm firmalar" }}>
              Yazımı kontrol edin. Firma listede yoksa şikayet yazarken adını yazabilirsiniz; üyeliksiz gönderimlerde firma kaydı yönetici onayından sonra oluşturulur.
            </EmptyState>
          ) : all === 0 ? (
            <EmptyState icon="🏢" title="Henüz firma yok">
              İlk şikayeti siz yazın; şikayet ettiğiniz firma burada listelenir, firmalar cevap verir ve sıralamalarda yerini alır.
            </EmptyState>
          ) : (
            <EmptyState icon="🏢" title="Bu sayfada firma yok" secondary={{ href: "/firmalar", label: "İlk sayfaya dön" }} />
          )}
        </div>
      )}
      {pages > 1 && (
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={href(n)} className={`rounded-lg px-3 py-1.5 text-sm ${n === page ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-200"}`}>{n}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
