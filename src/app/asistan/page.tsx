"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Topic = "teslimat" | "iade" | "abonelik" | "hizmet" | "diger";
type Stage = "once" | "basvuru" | "cevap-yok" | "cozulmedi";

const topics: { value: Topic; label: string; detail: string }[] = [
  { value: "teslimat", label: "Kargo / teslimat sorunu", detail: "Ürün ulaşmadı, gecikti veya eksik geldi" },
  { value: "iade", label: "Ücret / iade sorunu", detail: "Para iadesi yapılmadı veya ücret kesildi" },
  { value: "abonelik", label: "Abonelik / iptal", detail: "İptal, cayma veya otomatik yenileme" },
  { value: "hizmet", label: "Hizmet kalitesi", detail: "Ayıplı, eksik veya vaat edilenden farklı hizmet" },
  { value: "diger", label: "Diğer tüketici sorunu", detail: "Listede olmayan bir konu" },
];

const stages: { value: Stage; label: string }[] = [
  { value: "once", label: "Firmayla henüz iletişime geçmedim" },
  { value: "basvuru", label: "Firmaya yazılı başvuru yaptım" },
  { value: "cevap-yok", label: "Başvurdum ama yanıt alamadım" },
  { value: "cozulmedi", label: "Yanıt geldi ama sorun çözülmedi" },
];

function advice(topic: Topic, stage: Stage) {
  const evidence = topic === "teslimat" ? "Sipariş numarası, kargo takip ekranı, teslimat tarihi ve satıcıyla yazışmaları sakla."
    : topic === "iade" ? "Ödeme dekontu, fatura, iade talebi ve satıcının yazılı yanıtlarını sakla."
    : topic === "abonelik" ? "Abonelik sözleşmesi, iptal talebi, işlem tarihleri ve tahsilat kayıtlarını sakla."
    : topic === "hizmet" ? "Satın alma belgesi, hizmetin vaat edilen kapsamı ve sorunu gösteren tarihli kayıtları sakla."
    : "İşlem belgesi, tarih, firma yazışmaları ve yaşadığın sorunu somutlaştıran kayıtları sakla.";
  if (stage === "once") return {
    title: "Önce firmaya yazılı başvuru yap",
    body: "Sorunu kısa, tarih sıralı ve somut biçimde anlat. Ne talep ettiğini açıkça belirt ve başvurunun kayıt numarasını veya gönderim kanıtını sakla.",
    steps: [evidence, "Telefon görüşmesi yaptıysan görüşme tarihini ve varsa kayıt numarasını not et.", "Makul bir yanıt süresi tanı; acil yasal süreler varsa ayrıca kontrol et."],
  };
  if (stage === "basvuru") return {
    title: "Başvurunu belgeleyerek takip et",
    body: "Başvuru tarihini, kanalını ve varsa kayıt numarasını not et. Firma yanıtını yazılı olarak istemen, sonraki adımları netleştirir.",
    steps: [evidence, "Başvuru numaranı ve gönderim kanıtını sakla.", "Yanıt geldiğinde verilen çözümün talebini karşılayıp karşılamadığını kontrol et."],
  };
  if (stage === "cevap-yok") return {
    title: "Yanıtsız başvuruyu kayıt altına al",
    body: "İlk başvurunun tarihini ve kanıtını sakla. Uygun resmî başvuru yolunu seçerken işlem türü, tutar ve süreler önemlidir.",
    steps: [evidence, "Türkiye'de tüketici uyuşmazlıkları için e-Devlet üzerinden Tüketici Hakem Heyeti başvuru hizmetini ve güncel parasal sınırları kontrol et.", "Uyuşmazlık hakem heyetinin görev alanını aşıyorsa tüketici hukuku konusunda uzman bir hukukçudan yol haritası al."],
  };
  return {
    title: "Yanıtı ve talebini karşılaştır",
    body: "Firmanın yanıtını, ilk talebin ve belgelerinle birlikte değerlendir. Çözüm sağlanmadıysa yazılı itirazını ve resmî başvuru seçeneklerini incele.",
    steps: [evidence, "Firmanın hangi noktaya yanıt vermediğini açıkça belirt.", "Uyuşmazlığın türü, bedeli ve sürelerine göre e-Devlet Tüketici Hakem Heyeti hizmetini veya ilgili resmî başvuru yolunu kontrol et."],
  };
}

export default function ConsumerAssistant() {
  const [topic, setTopic] = useState<Topic>("teslimat");
  const [stage, setStage] = useState<Stage>("once");
  const [show, setShow] = useState(false);
  const result = useMemo(() => advice(topic, stage), [topic, stage]);
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="rounded-[2rem] bg-gradient-to-br from-[#17132e] via-[#28205c] to-[#14586b] p-6 text-white sm:p-9">
        <p className="text-xs font-black uppercase tracking-[.25em] text-amber-300">İFŞA tüketici rehberi</p>
        <h1 className="mt-3 text-3xl font-black sm:text-5xl">Sorununa göre yol haritanı oluştur</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100">Birkaç seçimle hangi kayıtları saklaman ve hangi adımları değerlendirmen gerektiğini öğren. Bu araç genel bilgilendirme sunar; yapay zekâ veya avukat hizmeti değildir.</p>
      </div>
      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <fieldset>
          <legend className="text-lg font-black">1. Sorunun hangi konuda?</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {topics.map((item) => <label key={item.value} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 transition ${topic === item.value ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-200" : "border-slate-200 hover:border-slate-300"}`}>
              <input type="radio" name="topic" value={item.value} checked={topic === item.value} onChange={() => { setTopic(item.value); setShow(false); }} className="mt-1 accent-indigo-600" />
              <span><span className="block text-sm font-extrabold text-slate-900">{item.label}</span><span className="mt-1 block text-xs text-slate-500">{item.detail}</span></span>
            </label>)}
          </div>
        </fieldset>
        <fieldset className="mt-7">
          <legend className="text-lg font-black">2. Firmayla iletişim durumun nedir?</legend>
          <div className="mt-3 grid gap-2">
            {stages.map((item) => <label key={item.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-semibold ${stage === item.value ? "border-indigo-500 bg-indigo-50" : "border-slate-200"}`}>
              <input type="radio" name="stage" value={item.value} checked={stage === item.value} onChange={() => { setStage(item.value); setShow(false); }} className="accent-indigo-600" />{item.label}
            </label>)}
          </div>
        </fieldset>
        <button type="button" onClick={() => setShow(true)} className="btn-primary mt-6 w-full py-3">Bana yol haritası oluştur</button>
      </section>
      {show && <section aria-live="polite" className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 sm:p-7">
        <p className="text-xs font-black uppercase tracking-widest text-emerald-800">Önerilen sonraki adım</p>
        <h2 className="mt-2 text-2xl font-black text-slate-950">{result.title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-700">{result.body}</p>
        <ul className="mt-4 space-y-3">{result.steps.map((step, index) => <li key={index} className="flex gap-3 text-sm leading-6 text-slate-800"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-200 text-xs font-black text-emerald-900">{index + 1}</span>{step}</li>)}</ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/sikayet-yaz" className="btn-primary">Şikayetini paylaş →</Link>
          <Link href="/yardim" className="btn-outline">Yardım merkezine git</Link>
        </div>
      </section>}
      <p className="mt-6 text-xs leading-5 text-slate-500">Not: Hakem heyeti görev sınırları, başvuru koşulları ve yasal süreler değişebilir. Somut uyuşmazlığın için e-Devlet ve ilgili resmî kurumların güncel bilgilerini esas al. Bu araç hukuki danışmanlık vermez.</p>
    </main>
  );
}
