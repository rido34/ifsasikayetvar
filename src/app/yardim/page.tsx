import Link from "next/link";
import { SITE_NAME, appUrl } from "@/config/site";
import JsonLd from "@/components/JsonLd";
import PageFrame from "@/components/PageFrame";

export const metadata = {
  title: "Sıkça Sorulan Sorular: Şikayet Nasıl Yazılır?",
  description: "Firma şikayeti nasıl yazılır, şikayet ne zaman yayınlanır, firma nasıl cevap verir, içerik kaldırma nasıl istenir? Sık sorulan soruların cevapları.",
};

const FAQ: { id: string; q: string; a: React.ReactNode; text?: string }[] = [
  {
    id: "nasil-sikayet-yazarim",
    q: "Nasıl şikayet yazarım?",
    text: "Üyeliksiz olarak anonim şikâyet gönderebilir veya ücretsiz hesap açarak şikâyetinizi profilinizden takip edebilirsiniz. Hesapla gönderimde e-posta doğrulaması istenebilir. Şikâyet Yaz sayfasında firmayı ve kategoriyi seçin, başlık ve açıklamayı yazın; isterseniz fotoğraf veya video ekleyin. Gönderdiğiniz içerik moderatör incelemesinden sonra yayımlanır.",
    a: (
      <ol className="list-decimal space-y-1 pl-5">
        <li>Üyeliksiz ve anonim olarak gönderebilir veya ücretsiz <Link href="/kayit" className="text-brand-700 underline">hesap açabilirsiniz</Link>. Hesapla gönderimde e-posta doğrulaması istenebilir.</li>
        <li><Link href="/sikayet-yaz" className="text-brand-700 underline">Şikayet Yaz</Link> sayfasında firmayı seçin (listede yoksa adını yazın, yeni firma olarak eklenir).</li>
        <li>Kategori seçin, başlık ve açıklamayı yazın; isterseniz fotoğraf/video ekleyin.</li>
        <li>Gönderin. Şikayetiniz moderatör onayından sonra yayınlanır.</li>
      </ol>
    ),
  },
  { id: "onay-sureci", q: "Şikayetim neden hemen yayınlanmadı? Onay süreci nasıl işliyor?", a: "Her şikayet yayınlanmadan önce bir moderatör tarafından kontrol edilir. Kişisel veri, hakaret, iftira, reklam gibi kurallara aykırı içerikler yayınlanmaz ya da düzenlenir. Durumunu profilinizden (Onay bekliyor / Yayında / Reddedildi) takip edebilirsiniz; reddedilirse sebebi yazılır." },
  { id: "firma-cevabi", q: "Firma şikayetime nasıl cevap verir?", a: `Firma yetkilisi, firma sayfasından hesabını sahiplenme başvurusu yapar; yönetici onaylarsa firma adına herkese açık cevap yazabilir. Cevap geldiğinde (e-posta bildirimi açıksa) size bildirim gider. Sorununuz çözülünce şikayetinizi "Çözüldü" olarak işaretleyip firmanın cevabını puanlayabilirsiniz.` },
  { id: "yorumlar", q: "Başkalarının şikayetlerine yorum yapabilir miyim?", a: "Evet. Giriş yapan herkes yayındaki şikayetlere yorum yazabilir ve şikayetlere/yorumlara 👍 beğen ya da 👎 beğenme oyu verebilir. Şikayet sahibi ve firma dışındaki kişilerin yorumları önce moderatör onayından geçer; onaylanana kadar yalnızca yorumu yazan görür." },
  { id: "dosya-limitleri", q: "Fotoğraf ve video yükleme limitleri nedir?", a: "Bir şikayete en fazla 5 fotoğraf (Doğrulanmış üyeler / mavi tik için 10 fotoğraf; JPG, PNG veya WEBP; her biri en fazla 5 MB) ve 1 video (MP4, MOV veya WEBM; en fazla 50 MB) ekleyebilirsiniz. Fotoğraflardaki konum (GPS) ve cihaz bilgileri otomatik silinir. Ekler de moderatör onayından sonra herkese açılır." },
  { id: "kisisel-veri", q: "Şikayetime telefon, TC kimlik no, IBAN gibi bilgi yazabilir miyim?", a: "Yazmayın. Bu tür kişisel veriler yazarken uyarı verilir ve kaydedilirken otomatik gizlenir." },
  {
    id: "icerik-kaldirma",
    q: "Hakkımdaki / firmamla ilgili bir içeriğin kaldırılmasını nasıl isterim?",
    text: "Kişilik haklarınızın ihlal edildiğini veya kişisel verilerinizin paylaşıldığını düşünüyorsanız İçerik Kaldırma Talebi formunu doldurun. Talepler en geç 24 saat içinde incelenir.",
    a: <>Kişilik haklarınızın ihlal edildiğini veya kişisel verilerinizin paylaşıldığını düşünüyorsanız <Link href="/icerik-kaldirma" className="text-brand-700 underline">İçerik Kaldırma Talebi</Link> formunu doldurun. Talepler en geç 24 saat içinde incelenir.</>,
  },
  { id: "sifre", q: "Şifremi unuttum, ne yapmalıyım?", text: "Giriş sayfasındaki Şifremi unuttum bağlantısından e-posta adresinizi yazın; şifre sıfırlama linki (1 saat geçerli, tek kullanımlık) e-postanıza gelir. E-posta gönderimi geçici olarak kapalıysa İletişim sayfasından bize yazın.", a: <>Giriş sayfasındaki <Link href="/sifremi-unuttum" className="text-brand-700 underline">Şifremi unuttum</Link> bağlantısından e-posta adresinizi yazın; şifre sıfırlama linki (1 saat geçerli, tek kullanımlık) e-postanıza gelir. E-posta gönderimi geçici olarak kapalıysa <Link href="/iletisim" className="text-brand-700 underline">İletişim</Link> sayfasından bize yazın.</> },
  { id: "bildirimler", q: "E-posta bildirimlerini nasıl kapatırım?", text: "Profilinizdeki bildirim tercihi kutusundan kapatabilir veya e-postalardaki \"almak istemiyorsanız\" bağlantısını kullanabilirsiniz. Bildirimler sitede (profilinizde) görünmeye devam eder.", a: <>Profilinizdeki <Link href="/profil" className="text-brand-700 underline">bildirim tercihi</Link> kutusundan kapatabilir veya e-postalardaki "almak istemiyorsanız" bağlantısını kullanabilirsiniz. Bildirimler sitede (profilinizde) görünmeye devam eder.</> },
  { id: "firma-sahiplenme", q: "Firma yetkilisiyim, ne yapmalıyım?", a: "Firmanızın sayfasındaki \"Bu firma sizin mi? Sahiplenin\" bağlantısından başvuru yapın; imza sirküleri veya vergi levhası gibi bir belge eklemeniz doğrulamayı hızlandırır (belgeler herkese kapalıdır, yalnızca yöneticiler görür). Onaylandıktan sonra Firma Paneli'nden şikayetleri görür, cevap yazar ve bildirimler için iletişim e-postanızı ekleyebilirsiniz." },
];

export default function Help() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: typeof f.a === "string" ? f.a : f.text ?? f.q } })),
  };
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Ana sayfa", item: appUrl() }, { "@type": "ListItem", position: 2, name: "Yardım", item: `${appUrl()}/yardim` }] };
  return (
    <PageFrame page="help">
      <JsonLd data={faqLd} />
      <JsonLd data={crumbs} />
      <h1 className="text-3xl font-extrabold">Yardım / Sıkça Sorulan Sorular</h1>
      <p className="mt-2 text-sm text-slate-600">{SITE_NAME} nasıl çalışır? Aradığınızı bulamazsanız <Link href="/iletisim" className="font-semibold text-brand-700">bize yazın</Link>.</p>
      <section aria-label="Yardım konuları" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { title: "Şikayet oluşturma", desc: "Şikayet yazma, yayın ve moderasyon süreci", href: "#nasil-sikayet-yazarim", icon: "📝" },
          { title: "Hesap ve güvenlik", desc: "Şifre, üyelik ve bildirim tercihleri", href: "#sifre", icon: "🔐" },
          { title: "Firma işlemleri", desc: "Firma sahiplenme ve cevap hakkı", href: "#firma-sahiplenme", icon: "🏢" },
          { title: "Görsel ve dosyalar", desc: "Fotoğraf, video ve dosya sınırları", href: "#dosya-limitleri", icon: "📎" },
          { title: "Gizlilik ve kişisel veriler", desc: "Güvenli paylaşım ve veri koruma", href: "#kisisel-veri", icon: "🛡️" },
          { title: "İçerik talepleri", desc: "Kaldırma ve düzeltme başvuruları", href: "#icerik-kaldirma", icon: "⚖️" },
        ].map((item) => <a key={item.title} href={item.href} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-300 hover:shadow-md"><span className="text-xl" aria-hidden>{item.icon}</span><h2 className="mt-2 text-sm font-extrabold">{item.title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{item.desc}</p><span className="mt-2 inline-block text-xs font-bold text-brand-700">Konuyu incele →</span></a>)}
      </section>
      <nav aria-label="Tüm sıkça sorulan sorular" className="mt-5 card p-4 text-sm"><h2 className="mb-3 font-extrabold">Tüm sorular</h2><ul className="grid gap-2 sm:grid-cols-2">{FAQ.map((f) => <li key={f.id}><a href={`#${f.id}`} className="text-brand-700 hover:underline">{f.q}</a></li>)}</ul></nav>
      <div className="mt-6 space-y-4">
        {FAQ.map((f) => (
          <section key={f.id} id={f.id} className="card p-5" data-testid="faq-item">
            <h2 className="font-bold">{f.q}</h2>
            <div className="mt-2 text-sm leading-relaxed text-slate-700">{f.a}</div>
          </section>
        ))}
      </div>
    </PageFrame>
  );
}
