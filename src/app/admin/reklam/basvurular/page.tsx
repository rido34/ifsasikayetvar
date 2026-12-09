import { requireAdmin } from "@/lib/session";
import { listAdInquiries } from "@/lib/ad-analytics";
import { setAdInquiryStatus } from "@/app/actions/ads";
import Link from "next/link";
import { listCompanyAdRequests } from "@/lib/company-ads";
import CompanyAdQueue from "@/components/admin/CompanyAdQueue";

export const dynamic="force-dynamic";
export const metadata={title:"Reklam Başvuruları"};

export default async function AdInquiriesPage() {
  await requireAdmin();
  const [inquiries, companyAds]=await Promise.all([listAdInquiries(),listCompanyAdRequests()]);
  return <main className="mx-auto max-w-6xl px-4 py-7">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Yönetim / Gelir</p><h1 className="mt-1 text-3xl font-black">Reklam veren başvuruları</h1><p className="mt-2 text-sm text-slate-500">Gelen reklam taleplerini incele ve durumlarını güncelle.</p></div><Link href="/admin/reklam" className="btn-outline">← Reklam yönetimi</Link></div>
    <CompanyAdQueue items={companyAds} />
    <h2 className="mt-10 text-2xl font-black">Genel reklam talepleri</h2>
    <div className="mt-5 space-y-4">{inquiries.map(item=><article key={item.id} className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-black">{item.company}</h2><p className="text-sm text-slate-500">{item.contactName} · {item.email} {item.phone ? "· "+item.phone : ""}</p>{item.website&&<a className="text-sm text-indigo-700 underline" href={item.website} target="_blank" rel="noreferrer">{item.website}</a>}</div><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">{item.status}</span></div>
      <p className="mt-3 text-sm leading-6 text-slate-700">{item.message}</p><p className="mt-2 text-xs text-slate-400">Talep: {item.requestedPlacement||"Belirtilmedi"} · {new Date(item.createdAt).toLocaleString("tr-TR")}</p>
      <div className="mt-4 flex flex-wrap gap-2"><a className="btn-outline" href={"mailto:"+item.email+"?subject="+encodeURIComponent("İFŞA Şikayetvar reklam başvurusu")}>E-posta gönder</a><form action={setAdInquiryStatus}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="status" value="CONTACTED"/><button className="btn-outline">İletişime geçildi</button></form><form action={setAdInquiryStatus}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="status" value="APPROVED"/><button className="btn-primary">Onayla</button></form><form action={setAdInquiryStatus}><input type="hidden" name="id" value={item.id}/><input type="hidden" name="status" value="REJECTED"/><button className="btn-danger">Reddet</button></form></div>
    </article>)}{!inquiries.length&&<div className="card p-10 text-center text-sm text-slate-500">Henüz reklam başvurusu yok.</div>}</div>
  </main>;
}
