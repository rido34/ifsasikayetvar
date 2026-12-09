import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import LogoutForm from "@/components/LogoutForm";

export const dynamic = "force-dynamic";

const links = [
  ["#genel", "Genel bakış"],
  ["#firmama-gelen", "Firmama gelen şikâyetler"],
  ["#paket", "Firma paketim"],
  ["#cuzdan", "Cüzdanım"],
  ["#reklam", "Reklam talebi"],
  ["#reklam-gecmisi", "Reklam geçmişi"],
  ["#firma-bilgileri", "Firma bilgilerim"],
] as const;

export default async function CompanyLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/firma-paneli");
  if (user.role === "ADMIN") redirect("/admin/ozet");
  if (!user.companyId || !user.company) redirect("/profil");
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <div><Link href="/firma-paneli" className="text-lg font-black">Firma Paneli</Link><p className="text-xs text-slate-500">{user.company.name} · Yalnızca kendi firmanızın işlemleri</p></div>
        <div className="flex items-center gap-2"><Link href={`/firma/${user.company.slug}`} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700">Firma sayfam ↗</Link><LogoutForm buttonClassName="btn-outline"/></div>
      </div>
      <nav aria-label="Firma paneli menüsü" className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-3">
        {links.map(([href,label]) => <a key={href} href={href} className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50">{label}</a>)}
      </nav>
    </header>
    <main>{children}</main>
    <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400">Firma çalışma alanı · <Link href="/" className="font-semibold text-slate-600">Ana site</Link></footer>
  </div>;
}
