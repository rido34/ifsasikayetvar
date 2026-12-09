"use client";

import { useMemo, useState } from "react";
import { sendSelectedMemberEmail } from "@/app/actions/admin-members";

type Member = {
  id: string; name: string; email: string; createdAt: string;
  emailVerified: boolean; announceEmail: boolean; company: boolean;
};

export default function MemberEmailCenter({ members, error, result }: {
  members: Member[]; error?: string; result?: string;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return q ? members.filter((m) => (m.name + " " + m.email).toLocaleLowerCase("tr").includes(q)) : members;
  }, [members, query]);
  const eligibleFiltered = filtered.filter((m) => m.emailVerified && m.announceEmail && !m.company);
  const toggle = (id: string) => setSelected((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
  const allVisibleSelected = eligibleFiltered.length > 0 && eligibleFiltered.every((m) => selected.includes(m.id));

  return <div className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
    <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-5 text-white shadow-xl sm:p-7">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-200">ÜYE İLETİŞİM MERKEZİ</p>
      <h1 className="mt-2 text-2xl font-black sm:text-3xl">Üyeleri seç, mesajını gönder</h1>
      <p className="mt-2 max-w-2xl text-sm text-indigo-100">Üye listesinden tek kişiyi veya birden fazla kişiyi seç. Mesaj yalnızca seçtiğin üyelere e-posta olarak gönderilir.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/10 p-3"><b className="block text-2xl">{members.filter(m=>!m.company).length}</b><span className="text-xs text-indigo-100">Kayıtlı üye</span></div>
        <div className="rounded-2xl bg-white/10 p-3"><b className="block text-2xl">{members.filter(m=>!m.company && m.emailVerified && m.announceEmail).length}</b><span className="text-xs text-indigo-100">E-posta alabilir</span></div>
        <div className="col-span-2 rounded-2xl bg-white/10 p-3 sm:col-span-1"><b className="block text-2xl">{selected.length}</b><span className="text-xs text-indigo-100">Seçilen</span></div>
      </div>
    </section>

    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">{error}</div>}
    {result && (() => { const [sent,failed,skipped]=result.split("-").map(Number); return <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">Gönderim tamamlandı · Başarılı: <b>{sent}</b> · Başarısız: <b>{failed}</b> · İzin/doğrulama nedeniyle atlanan: <b>{skipped}</b></div>; })()}

    <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-extrabold">Üye listesi ({members.filter(m=>!m.company).length})</h2><span className="text-xs text-slate-500">Seçim: {selected.length}</span></div>
          <input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="İsim veya e-posta ara..." className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={()=>setSelected(old=>[...new Set([...old,...eligibleFiltered.map(m=>m.id)])])} className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800">Görünen uygun üyeleri seç</button>
            <button type="button" onClick={()=>setSelected([])} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700">Seçimi temizle</button>
          </div>
        </div>
        <div className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">
          {filtered.filter(m=>!m.company).map((m)=><label key={m.id} className="flex cursor-pointer items-start gap-3 p-4 hover:bg-slate-50">
            <input type="checkbox" checked={selected.includes(m.id)} disabled={!m.emailVerified || !m.announceEmail} onChange={()=>toggle(m.id)} className="mt-1 h-4 w-4 accent-indigo-700" />
            <span className="min-w-0 flex-1"><b className="block truncate text-sm text-slate-900">{m.name || "İsimsiz üye"}</b><span className="block break-all text-xs text-slate-500">{m.email}</span><span className="mt-1 flex flex-wrap gap-1.5 text-[10px]">{m.emailVerified ? <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">E-posta doğrulanmış</span> : <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-700">Doğrulanmamış</span>}{m.announceEmail ? <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-700">E-posta izni açık</span> : <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-500">E-posta izni kapalı</span>}</span></span>
          </label>)}
          {!filtered.some(m=>!m.company) && <p className="p-8 text-center text-sm text-slate-500">Aramana uygun üye bulunamadı.</p>}
        </div>
      </section>

      <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-lg font-extrabold">Mesaj oluştur</h2>
        <p className="mt-1 text-sm text-slate-500">Seçilen {selected.length} üyeye gönderilir. Tek seferde en fazla 40 alıcı.</p>
        <form action={sendSelectedMemberEmail} className="mt-4 space-y-3">
          {selected.map(id=><input key={id} type="hidden" name="userId" value={id} />)}
          <label className="block text-sm font-semibold">Konu<input name="subject" required minLength={3} maxLength={120} placeholder="Mesajın konusu" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
          <label className="block text-sm font-semibold">Mesaj<textarea name="message" required minLength={5} maxLength={4000} rows={7} placeholder="Üyelere göndermek istediğin mesajı yaz..." className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
          <div className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Yalnızca e-postası doğrulanmış ve duyuru e-postası izni açık üyeler gönderime alınır. Firma hesapları bu listede gösterilmez. Üyelere reklam/tanıtım e-postası gönderirken izin ve mevzuat yükümlülüklerine dikkat et.</div>
          <button disabled={!selected.length || selected.length>40} className="w-full rounded-xl bg-indigo-700 px-4 py-3 font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-40">✉ Seçilen {selected.length} üyeye gönder</button>
        </form>
      </section>
    </div>
  </div>;
}
