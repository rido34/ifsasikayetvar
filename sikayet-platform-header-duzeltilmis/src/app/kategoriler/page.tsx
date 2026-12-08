import { db } from "@/lib/db";
import CategoryExplorer from "@/components/categories/CategoryExplorer";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Şikayet Kategorileri",
  description: "Banka, kargo, telekom, e-ticaret, turizm ve daha fazlası: kategoriye göre firma şikayetlerini ve dolandırıcılık bildirimlerini bul.",
};

export default async function CategoriesPage() {
  const [categories, counts] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    db.complaint.groupBy({ by: ["categoryId"], where: { status: "APPROVED" }, _count: { _all: true } }),
  ]);
  const n = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  const items = categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon, groupName: c.groupName, count: n.get(c.id) || 0 }));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Tüm kategoriler</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">Şikayetini doğru yere yazman için {items.length} kategori var. Ara veya gruba göz at, birine tıklayınca o alandaki şikayetler açılır.</p>
      <div className="mt-6"><CategoryExplorer categories={items} /></div>
    </div>
  );
}
