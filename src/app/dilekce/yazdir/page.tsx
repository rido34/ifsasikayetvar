"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function PetitionPrintPage() {
  const [petition, setPetition] = useState("");
  useEffect(() => { setPetition(sessionStorage.getItem("petitionText") || ""); }, []);
  return <main className="min-h-screen bg-white px-5 py-8 text-slate-900">
    <style jsx global>{`@media print { header, footer, nav, button, .no-print { display:none !important } body { background:#fff !important } main { padding:0 !important; min-height:0 !important } .petition-paper { box-shadow:none !important; border:0 !important; padding:0 !important; max-width:none !important } } `}</style>
    <div className="no-print mx-auto mb-6 flex max-w-4xl items-center justify-between gap-3">
      <Link href="/dilekce" className="text-sm text-slate-600 underline">← Dilekçe sayfasına dön</Link>
      <button onClick={() => window.print()} className="rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white">PDF olarak kaydet</button>
    </div>
    {petition ? <article className="petition-paper mx-auto max-w-4xl border border-slate-200 bg-white p-[2cm] shadow-xl">
      <pre className="whitespace-pre-wrap break-words font-serif text-[12pt] leading-[1.6]">{petition}</pre>
    </article> : <div className="mx-auto max-w-xl rounded-xl border border-slate-200 p-6 text-center">
      <p>Dilekçe metni bulunamadı. Lütfen önce dilekçenizi oluşturun.</p><Link href="/dilekce" className="mt-4 inline-block text-rose-700 underline">Dilekçe oluştur</Link>
    </div>}
  </main>;
}
