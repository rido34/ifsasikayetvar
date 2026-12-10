import { requireAdmin } from "@/lib/session";
import TvPublisher from "@/components/admin/TvPublisher";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "İFŞA TV Yayın Yönetimi" };

export default async function AdminTvPage() {
  await requireAdmin();
  return <main className="mx-auto max-w-5xl px-4 py-8"><div className="mb-6"><Link href="/admin/ozet" className="text-sm font-bold text-indigo-700">← Yönetim paneli</Link><h1 className="mt-3 text-3xl font-black">İFŞA TV yayın yönetimi</h1><p className="mt-2 text-sm text-slate-600">Video ve açıklamayı ekle; yayımla düğmesiyle içerik doğrudan İFŞA TV arşivine eklenir.</p></div><TvPublisher /></main>;
}
