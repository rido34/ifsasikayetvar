import Link from "next/link";
import type { Metadata } from "next";
import { pageAlternates } from "@/config/site";

export const metadata: Metadata = {
  title: "Şikayetvar Alternatifi: İFŞA Şikayetvar | Bağımsız Şikayet Platformu",
  description: "Şikayetvar alternatifi arayanlar için İFŞA Şikayetvar'ı keşfedin. Şikayet paylaşın, firma yanıtlarını takip edin ve kullanıcıların bildirdiği çözüm durumlarını inceleyin.",
  alternates: pageAlternates("/sikayetvar-alternatifi"),
  openGraph: {
    title: "Şikayetvar Alternatifi: İFŞA Şikayetvar",
    description: "İFŞA Şikayetvar, tüketici deneyimlerini paylaşmak ve firma yanıtlarını takip etmek için bağımsız bir şikayet platformudur.",
    url: "/sikayetvar-alternatifi",
    type: "article",
  },
};

const faqs = [
  {
    question: "İFŞA Şikayetvar, Şikayetvar ile aynı şirket mi?",
    answer: "Hayır. İFŞA Şikayetvar bağımsız bir şikayet platformudur. Şikayetvar markasıyla veya Şikayetvar.com ile bağlantılı değildir.",
  },
  {
    question: "İFŞA Şikayetvar'da neler yapabilirim?",
    answer: "Tüketici deneyimlerini ve yaşadığınız sorunları paylaşabilir, yayınlanan şikayetleri inceleyebilir, firma yanıtlarını ve kullanıcıların bildirdiği çözüm durumlarını takip edebilirsiniz.",
  },
  {
    question: "Şikayet yazmak için üye olmak gerekir mi?",
    answer: "Platformda sunulan üyeliksiz şikayet gönderim seçeneğini kullanabilirsiniz. Gönderiler yayın öncesinde platform kurallarına göre incelenir.",
  },
  {
    question: "Bir şikayetin çözüldüğü nasıl anlaşılır?",
    answer: "Çözüm durumu kullanıcı tarafından bildirilir. Bu işaret tek başına resmî karar veya bağımsız doğrulama anlamına gelmez.",
  },
];

export default function SikayetvarAlternatifiPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
      <header className="rounded-3xl bg-gradient-to-br from-[#17132e] via-[#28205c] to-[#14586b] p-7 text-white sm:p-10">
        <p className="text-xs font-extrabold uppercase tracking-[.22em] text-amber-300">Bağımsız tüketici platformu</p>
        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">Şikayetvar alternatifi arıyorsanız: İFŞA Şikayetvar</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-indigo-100 sm:text-base">
          İFŞA Şikayetvar; yaşadığınız müşteri deneyimlerini paylaşabileceğiniz, firmaların yanıtlarını takip edebileceğiniz
          ve kullanıcıların bildirdiği çözüm durumlarını inceleyebileceğiniz bağımsız bir şikayet platformudur.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/sikayet-yaz" className="rounded-xl bg-amber-300 px-5 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-200">Şikayetini paylaş</Link>
          <Link href="/sikayetler" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white hover:bg-white/10">Yayınlanan şikayetleri incele</Link>
        </div>
      </header>

      <section className="mt-9">
        <h2 className="text-2xl font-black text-slate-950">İFŞA Şikayetvar nasıl çalışır?</h2>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          Bir firma, ürün veya hizmet hakkında yaşadığınız deneyimi ilgili kategori altında paylaşabilirsiniz.
          Yayınlanan içerikleri okuyabilir, firma profillerini inceleyebilir ve varsa firma yanıtlarını aynı şikayet
          üzerinden takip edebilirsiniz. Kullanıcı tarafından çözüldüğü bildirilen kayıtlar da ayrıca görüntülenebilir.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-extrabold">Şikayet ve deneyim paylaşımı</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Kargo, e-ticaret, bankacılık, telekomünikasyon, ulaşım ve farklı hizmet alanlarındaki deneyimlerinizi ilgili kategoriye ekleyin.</p>
          </article>
          <article className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-extrabold">Firma yanıtlarını takip etme</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Yayınlanan şikayetlere verilen firma yanıtlarını ilgili kayıt üzerinden inceleyin.</p>
          </article>
          <article className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-extrabold">Kullanıcı bildirimli çözüm durumu</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Kullanıcıların çözüldü olarak işaretlediği deneyimleri görün. Bu işaretin kullanıcı bildirimi olduğunu unutmayın.</p>
          </article>
          <article className="rounded-2xl border border-slate-200 p-5">
            <h3 className="font-extrabold">Firma ve kategori rehberi</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Firma profillerine ve konu kategorilerine ulaşarak benzer tüketici deneyimlerini keşfedin.</p>
          </article>
        </div>
      </section>

      <section className="mt-10 rounded-3xl border border-indigo-100 bg-indigo-50 p-6 sm:p-8">
        <h2 className="text-xl font-black text-slate-950">Şikayetvar alternatifi seçerken nelere bakılmalı?</h2>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          Bir şikayet platformunu değerlendirirken içeriklerin nasıl incelendiğine, firmaların yanıt verebilmesine,
          çözüm durumunun nasıl belirtildiğine, kişisel verilerin korunmasına ve kullanım koşullarının açıklığına bakın.
          İFŞA Şikayetvar bu süreçleri kendi platform kuralları ve yayın ilkeleri çerçevesinde yürütür.
        </p>
        <p className="mt-3 text-xs leading-6 text-slate-600">
          Bilgilendirme: İFŞA Şikayetvar bağımsız bir platformdur; Şikayetvar.com veya başka bir şikayet sitesiyle
          aynı kuruluş değildir ve bu markalar tarafından işletilmez ya da desteklenmez.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-black text-slate-950">Sık sorulan sorular</h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-5">
          {faqs.map((faq) => (
            <article key={faq.question} className="py-5">
              <h3 className="font-extrabold text-slate-900">{faq.question}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <nav aria-label="İFŞA Şikayetvar bağlantıları" className="mt-10 flex flex-wrap gap-4 border-t border-slate-200 pt-6 text-sm font-bold">
        <Link href="/sikayetler" className="text-indigo-700 hover:underline">Şikayetleri incele →</Link>
        <Link href="/firmalar" className="text-indigo-700 hover:underline">Firma rehberi →</Link>
        <Link href="/kategoriler" className="text-indigo-700 hover:underline">Şikayet kategorileri →</Link>
        <Link href="/yardim" className="text-indigo-700 hover:underline">Yardım merkezi →</Link>
      </nav>
    </main>
  );
}
