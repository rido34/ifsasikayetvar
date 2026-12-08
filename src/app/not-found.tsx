import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sayfa bulunamadı", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <div className="text-6xl">🔍</div>
      <h1 className="mt-4 text-2xl font-extrabold">Sayfa bulunamadı</h1>
      <p className="mt-2 text-slate-500">Aradığınız sayfa kaldırılmış veya hiç var olmamış olabilir.</p>
      <Link href="/" className="btn-primary mt-6">Ana sayfaya dön</Link>
    </div>
  );
}
