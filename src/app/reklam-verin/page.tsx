import Link from "next/link";
import AdvertiserApplicationForm from "@/components/AdvertiserApplicationForm";
import { SUPPORT_EMAIL, CONTACT_PUBLIC_EMAIL } from "@/config/site";

export const metadata={title:"Reklam Verin",description:"İFŞA Şikayetvar reklam alanlarında markanızı ve hizmetlerinizi tanıtın."};

const areas=[
 ["Ana sayfa üst banner","Gündem alanının hemen altında, yüksek görünürlük"],
 ["İçerik arası sponsorlu alan","İFŞA TV ve içerik akışı arasında"],
 ["Ana sayfa alt banner","Kategoriler ve firma alanlarına yakın"],
 ["Ana sayfa kapanış alanı","Sayfanın alt bölümünde, footer öncesinde"]
];

export default function AdvertisePage(){
 return <main className="mx-auto max-w-5xl px-4 py-12">
  <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-rose-950 p-7 text-white sm:p-10">
   <p className="text-xs font-extrabold uppercase tracking-[.2em] text-rose-300">İFŞA ŞİKAYETVAR · REKLAM</p>
   <h1 className="mt-3 max-w-2xl text-3xl font-black sm:text-5xl">Markanızı doğru yerde görünür kılın.</h1>
   <p className="mt-4 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">Web sitemizdeki sponsorlu reklam alanlarında ürününüzü veya hizmetinizi tanıtın. Reklamlar açıkça sponsorlu olarak etiketlenir; kullanıcı şikayetlerinin sıralamasını ve firma puanlarını etkilemez.</p>
   <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("İFŞA Şikayetvar reklam başvurusu")}`} className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-950">Reklam başvurusu yap ↗</a>
  </section>
  <section className="mt-9"><h2 className="text-2xl font-black">Reklam alanları</h2><p className="mt-2 text-sm text-slate-500">Yayın alanları ana sayfada aşağıdaki konumlarda sunulur.</p><div className="mt-5 grid gap-3 sm:grid-cols-2">{areas.map(([title,note],i)=><article key={title} className="card p-5"><span className="text-xs font-bold text-indigo-600">ALAN 0{i+1}</span><h3 className="mt-2 font-extrabold">{title}</h3><p className="mt-1 text-sm text-slate-500">{note}</p></article>)}</div></section>
  <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-xl font-black">Reklam başvuru formu</h2><p className="mt-2 text-sm text-slate-600">Bilgilerinizi gönderin; başvurunuz yönetim ekibimizin onay kuyruğuna düşsün.</p><AdvertiserApplicationForm /><div className="mt-6 border-t border-slate-100 pt-5"><h3 className="font-extrabold">Diğer iletişim kanalları</h3><p className="mt-2 text-sm text-slate-600">Reklam formatı, yayın süresi ve uygunluk için bize ulaşın.</p><div className="mt-3 flex flex-wrap gap-3 text-sm font-bold"><a className="text-indigo-700 underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Reklam başvurusu")}`}>{SUPPORT_EMAIL}</a><a className="text-indigo-700 underline" href={`mailto:${CONTACT_PUBLIC_EMAIL}`}>{CONTACT_PUBLIC_EMAIL}</a><Link className="text-indigo-700 underline" href="/iletisim">İletişim formu</Link></div></div></section>
 </main>
}