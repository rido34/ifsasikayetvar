import Link from "next/link";
import { pageAlternates } from "@/config/site";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { normalizeTr } from "@/lib/search";
import { parseApprovedDateRange } from "@/lib/date-range";
import { db } from "@/lib/db";
import { cardInclude } from "@/lib/queries";
import ComplaintCard from "@/components/ComplaintCard";
import EmptyState from "@/components/EmptyState";
import CategorySideList from "@/components/categories/CategorySideList";
import { groupCategories } from "@/lib/categories";
import { meTooViewer } from "@/lib/metoo-query";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const hasDateFilter = !!(sp.baslangic || sp.bitis);
  const page = Math.max(1, Number(sp.sayfa) || 1);
  const cat = sp.kategori ? await db.category.findUnique({ where: { slug: sp.kategori }, select: { name: true } }) : null;
  const suffix = page > 1 ? ` - Sayfa ${page}` : "";
  if (q || hasDateFilter) return { title: q ? `"${q}" şikayetleri${suffix}` : `Tarih filtreli şikayetler${suffix}`, robots: { index: false, follow: true } }; // filtreli sonuçlar dizine alınmaz
  if (cat) {
    return {
      title: `${cat.name} Şikayetleri${suffix}`,
      description: `${cat.name} alanında yayınlanan tüketici ve firma şikayetlerini inceleyin; firma yanıtlarını ve kullanıcıların bildirdiği çözüm durumlarını takip edin.`,
      alternates: pageAlternates(`/sikayetler?kategori=${sp.kategori}${page > 1 ? `&sayfa=${page}` : ""}`),
    };
  }
  return {
    title: `Firma Şikayetleri${suffix}`,
    description: "Firmalar hakkında yayınlanmış tüketici şikayetlerini inceleyin. Kargo, bankacılık, e-ticaret ve farklı sektörlerde firma yanıtlarını ve kullanıcıların bildirdiği çözüm durumlarını takip edin.",
    alternates: pageAlternates(page > 1 ? `/sikayetler?sayfa=${page}` : "/sikayetler"),
  };
}
const PER = 10;

export default async function List({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const kategori = sp.kategori || "";
  const sirala = sp.sirala === "populer" ? "populer" : sp.sirala === "banada" ? "banada" : "yeni";
  const durum = sp.durum || "";
  const dateRange = parseApprovedDateRange(sp.baslangic, sp.bitis);
  const baslangic = dateRange ? (sp.baslangic || "") : "";
  const bitis = dateRange ? (sp.bitis || "") : "";
  const page = Math.max(1, Number(sp.sayfa) || 1);

  const where: Prisma.ComplaintWhereInput = { status: "APPROVED" };
  const qn = normalizeTr(q);
  if (qn) where.OR = [{ searchText: { contains: qn } }, { company: { nameNorm: { contains: qn } } }];
  if (kategori) where.category = { slug: kategori };
  if (durum === "cozuldu") where.resolved = true;
  if (durum === "bekliyor") where.resolved = false;
  if (dateRange && (dateRange.start || dateRange.endExclusive)) {
    where.approvedAt = {
      ...(dateRange.start ? { gte: dateRange.start } : {}),
      ...(dateRange.endExclusive ? { lt: dateRange.endExclusive } : {}),
    };
  }

  // Öne çıkanlar yalnızca tarih filtresi yokken sabitlenir; tarih araması gerçek yayın tarihine göre sıralanır.
  const pinned = page === 1 && !qn && !baslangic && !bitis ? await db.complaint.findMany({ where: { ...where, OR: [{ featuredUntil: { gt: new Date() } }, { promotionUntil: { gt: new Date() } }] }, include: cardInclude, orderBy: [{ promotionUntil: "desc" }, { featuredUntil: "desc" }], take: 3 }) : [];
  const [items, total, categories, companies] = await Promise.all([
    db.complaint.findMany({ where: pinned.length ? { ...where, id: { notIn: pinned.map((p) => p.id) } } : where, include: cardInclude, orderBy: sirala === "populer" ? { views: "desc" } : sirala === "banada" ? [{ meTooCount: "desc" }, { approvedAt: "desc" }] : { approvedAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.complaint.count({ where }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    qn ? db.company.findMany({ where: { nameNorm: { contains: qn } }, take: 5 }) : Promise.resolve([]),
  ]);
  const { user, mine } = await meTooViewer([...pinned, ...items].map((c) => c.id));
  const pages = Math.max(1, Math.ceil(total / PER));
  const qs = (o: Record<string, string | number>) => {
    const p = new URLSearchParams({ ...(q && { q }), ...(kategori && { kategori }), ...(durum && { durum }), ...(baslangic && { baslangic }), ...(bitis && { bitis }), sirala, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) });
    return `/sikayetler?${p}`;
  };
  const catName = categories.find((c) => c.slug === kategori)?.name;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">{q ? `"${q}" için sonuçlar` : catName ? `${catName} şikayetleri` : "Firma Şikayetleri"}</h1>
      <p className="mt-1 text-sm text-slate-500">{total} şikayet bulundu</p>
      {!q && <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{catName ? `${catName} kategorisindeki yayınlanmış tüketici deneyimlerini inceleyin.` : "İFŞA Şikayetvar şikayet sayfasında firmalar hakkında paylaşılan müşteri deneyimlerini, şirket yanıtlarını ve kullanıcıların bildirdiği çözüm durumlarını inceleyebilirsiniz."}</p>}
      <form className="mt-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Ara…" className="input max-w-xs" />
        <select name="kategori" defaultValue={kategori} className="input w-auto max-w-[16rem]">
          <option value="">Tüm kategoriler</option>
          {groupCategories(categories).map(([g, list]) => <optgroup key={g} label={g}>{list.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</optgroup>)}
        </select>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">Başlangıç <input aria-label="Başlangıç tarihi" type="date" name="baslangic" defaultValue={baslangic} className="input w-auto" /></label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">Bitiş <input aria-label="Bitiş tarihi" type="date" name="bitis" defaultValue={bitis} min={baslangic || undefined} className="input w-auto" /></label>
        <select name="durum" defaultValue={durum} className="input w-auto">
          <option value="">Tüm durumlar</option>
          <option value="cozuldu">Çözülenler</option>
          <option value="bekliyor">Çözülmeyenler</option>
        </select>
        <select name="sirala" defaultValue={sirala} className="input w-auto">
          <option value="yeni">En yeni</option>
          <option value="populer">En popüler</option>
          <option value="banada">En çok “Bana da oldu” alanlar</option>
        </select>
        <button className="btn-primary">Filtrele</button>
      </form>

      {companies.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          <span className="text-slate-500">Firmalar:</span>
          {companies.map((c) => <Link key={c.id} href={`/firma/${c.slug}`} className="rounded-full bg-white px-3 py-1 font-semibold ring-1 ring-slate-200 hover:ring-brand-500">{c.name}</Link>)}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-4">
        <div className="grid content-start gap-4 lg:col-span-3">
          {pinned.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.userId, loggedIn: !!user }} />)}
          {items.length || pinned.length ? items.map((c) => <ComplaintCard key={c.id} c={c} meToo={{ count: c.meTooCount, mine: mine.has(c.id), isAuthor: user?.id === c.userId, loggedIn: !!user }} />) : q || kategori || durum || baslangic || bitis ? (
            <EmptyState icon="🔍" title={q ? `"${q}" için şikayet bulunamadı` : "Bu filtrelere uygun şikayet yok"} secondary={{ href: "/sikayetler", label: "Filtreleri temizle" }}>
              Yazımı kontrol edebilir, daha kısa bir arama deneyebilirsiniz. Aradığınız sorunu yaşadıysanız ilk şikayeti siz yazın; başkalarına da yol göstermiş olursunuz.
            </EmptyState>
          ) : (
            <EmptyState icon="📝" title="Henüz yayınlanmış şikayet yok">
              İlk şikayeti siz yazın. Şikayetler moderatör onayından sonra burada herkese görünür ve firmalar cevap verebilir.
            </EmptyState>
          )}
          {pages > 1 && (
            <div className="flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={qs({ sayfa: n })} className={`rounded-lg px-3 py-1.5 text-sm ${n === page ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-200"}`}>{n}</Link>
              ))}
            </div>
          )}
        </div>
        <CategorySideList categories={categories} current={kategori} />
      </div>
    </div>
  );
}
