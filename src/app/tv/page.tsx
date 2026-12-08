import Link from "next/link";

export const metadata = {
  title: "İFŞA TV | İfşa Şikayetvar",
  description: "İFŞA TV yayın merkezi. Gündem, tüketici rehberi ve dosya yayınları.",
};

const CHANNEL_URL = "https://youtube.com/@ifsadolandrcsayfalar";

export default function TvPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <div className="overflow-hidden rounded-[2rem] bg-[#090d18] text-white shadow-2xl">
        <div className="border-b border-white/10 px-6 py-5 sm:px-10">
          <p className="text-xs font-black tracking-[.28em] text-rose-300">İFŞA ŞİKAYET VAR PRESENTS</p>
          <h1 className="mt-2 text-3xl font-black sm:text-5xl">İFŞA TV</h1>
          <p className="mt-2 text-sm text-slate-400">Gündem • Dosyalar • Tüketici rehberi</p>
        </div>
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1.5fr_1fr]">
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(225,29,72,.25),transparent_55%),linear-gradient(145deg,#172033,#0d1320)] p-8 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-3xl bg-rose-600 text-2xl font-black shadow-lg shadow-rose-950/40">TV</div>
            <p className="mt-6 text-xs font-black tracking-[.25em] text-amber-200">YAYIN AKIŞI HAZIRLANIYOR</p>
            <h2 className="mt-3 text-2xl font-black sm:text-3xl">İlk yayın çok yakında</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">Bu ekran, kanal videoları eklendiğinde otomatik oynatma ve tekrar akışı için hazırlandı. Şimdilik yayın varmış gibi sahte bir video gösterilmiyor.</p>
            <a href={CHANNEL_URL} target="_blank" rel="noreferrer" className="mt-6 rounded-full bg-rose-600 px-6 py-3 text-sm font-extrabold hover:bg-rose-500">YouTube kanalını ziyaret et ↗</a>
          </div>
          <aside className="space-y-4">
            <h2 className="text-sm font-black tracking-widest text-slate-400">YAYIN KUŞAKLARI</h2>
            {[
              ["01", "Gündem", "Güncel tüketici başlıkları"],
              ["02", "İfşa dosyaları", "Belgeler, yanıtlar ve gelişmeler"],
              ["03", "Tüketici rehberi", "Haklar ve başvuru yolları"],
              ["04", "Çözüme kavuşanlar", "Sonuçlanan süreçlerden örnekler"],
            ].map(([n, title, description]) => (
              <div key={n} className="rounded-2xl border border-white/10 bg-white/[.04] p-4">
                <span className="text-xs font-black text-rose-300">{n}</span>
                <h3 className="mt-1 font-extrabold">{title}</h3>
                <p className="mt-1 text-xs text-slate-400">{description}</p>
              </div>
            ))}
            <p className="rounded-2xl bg-amber-300/10 p-4 text-xs leading-5 text-amber-100">Tekrar oynatma, video listesi oluşturulduğunda sırayla ve döngü halinde çalışacak. Henüz video olmadığı için otomatik oynatılacak içerik bulunmuyor.</p>
          </aside>
        </div>
      </div>
      <div className="mt-6"><Link href="/" className="text-sm font-bold text-indigo-700 hover:underline">← Ana sayfaya dön</Link></div>
    </main>
  );
}
