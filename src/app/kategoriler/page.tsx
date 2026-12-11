import { db } from "@/lib/db";
import CategoryExplorer from "@/components/categories/CategoryExplorer";
import { pageAlternates } from "@/config/site";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Şikayet Kategorileri | Firma ve Tüketici Şikayetleri",
  description: "Banka, kargo, telekomünikasyon, e-ticaret, turizm ve diğer alanlardaki yayınlanmış tüketici şikayetlerini kategoriye göre keşfedin. Deneyimleri inceleyin veya kendi şikayetinizi paylaşın.",
  alternates: pageAlternates("/kategoriler"),
};

export default async function CategoriesPage() {
  const [categories, counts] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.complaint.groupBy({ by: ["categoryId"], where: { status: "APPROVED", isSample: false }, _count: { _all: true } }),
  ]);
  const n = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  const items = categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon, groupName: c.groupName, count: n.get(c.id) || 0 }));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Tüketici Şikayet Kategorileri</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
        Bankacılık, kargo, telekomünikasyon, alışveriş, turizm ve farklı sektörlerdeki yayınlanmış tüketici deneyimlerini inceleyin. Bir kategori seçerek ilgili firma şikayetlerine ulaşabilir, yaşadığınız sorunu da paylaşabilirsiniz.
      </p>
      <div className="mt-6"><CategoryExplorer categories={items} /></div>
    </div>
  );
}
