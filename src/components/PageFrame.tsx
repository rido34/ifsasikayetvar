import Link from "next/link";
import type { ReactNode } from "react";
import AdSlot from "@/components/AdSlot";

type PageKey = "contact" | "help" | "legal" | "packages";
const content = {
  contact: {
    leftTitle: "İletişim merkezi",
    left: [["Yardım ve SSS", "/yardim"], ["İçerik kaldırma", "/icerik-kaldirma"], ["Şikayet yaz", "/sikayet-yaz"]],
    rightTitle: "Size nasıl yardımcı olabiliriz?",
    right: [["Genel destek", "Sorun ve önerilerinizi iletişim formundan iletin."], ["İçerik talepleri", "İçerik kaldırma başvuruları için özel formu kullanın."], ["Sosyal medya", "Duyuru ve güncellemelerimizi takip edin."]],
  },
  help: {
    leftTitle: "Hızlı yardım",
    left: [["Şikayet yaz", "/sikayet-yaz"], ["Üye ol", "/kayit"], ["Giriş yap", "/giris"], ["İletişim", "/iletisim"]],
    rightTitle: "Yardım alırken",
    right: [["Güvenli paylaşım", "Telefon, kimlik numarası, IBAN ve özel adres gibi bilgileri paylaşmayın."], ["Tarafsız anlatım", "Kendi deneyiminizi tarih ve belge gibi doğrulanabilir ayrıntılarla aktarın."], ["İçerik talepleri", "Kaldırma ve düzeltme talepleri için ilgili başvuru kanalını kullanın."]],
  },
  legal: {
    leftTitle: "Yasal belgeler",
    left: [["Kullanım koşulları", "/yasal/kullanim-kosullari"], ["Gizlilik politikası", "/yasal/gizlilik"], ["KVKK metni", "/yasal/kvkk"], ["Çerez politikası", "/yasal/cerez-politikasi"]],
    rightTitle: "Önemli hatırlatma",
    right: [["Kullanıcı sorumluluğu", "Paylaşımlarınızın doğru, kişisel deneyime dayalı ve hukuka uygun olmasına dikkat edin."], ["Kişisel veriler", "Kendinize veya başkalarına ait hassas bilgileri herkese açık paylaşmayın."], ["Destek", "Yasal veya içerik talepleriniz için iletişim kanallarımızı kullanın."]],
  },
  packages: {
    leftTitle: "Firma merkezi",
    left: [["Firma sayfanı bul", "/firmalar"], ["Firma paneli", "/firma-paneli"], ["Paketleri incele", "/paketler"], ["Reklam verin", "/reklam-verin"]],
    rightTitle: "Şeffaflık ilkesi",
    right: [["Paketler ne sağlar?", "Paketler firma görünürlüğü ve yönetim araçları sunar."], ["Bağımsız şikayetler", "Ücretli paketler şikayetleri sildirmez veya sıralamayı değiştirmez."], ["Sorularınız mı var?", "Satın alma öncesinde destek ekibimize ulaşabilirsiniz."]],
  },
} satisfies Record<PageKey, {leftTitle:string;left:string[][];rightTitle:string;right:string[][]}>;

export default async function PageFrame({ page, children }: { page: PageKey; children: ReactNode }) {
  const data = content[page];
  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 py-5 sm:px-5 sm:py-8">
      <AdSlot slot={`${page}-top` as "contact-top" | "help-top" | "legal-top" | "packages-top"} />
      <div className="grid items-start gap-5 xl:grid-cols-[210px_minmax(0,760px)_250px] xl:justify-center xl:gap-7">
        <aside className="hidden xl:block">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900">{data.leftTitle}</h2>
            <nav className="mt-3 space-y-1">{data.left.map(([label,href])=><Link key={href} href={href} className="block rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700">{label} <span aria-hidden>→</span></Link>)}</nav>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
        <aside className="hidden xl:block">
          <div className="sticky top-24 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-extrabold text-slate-900">{data.rightTitle}</h2>
              <div className="mt-3 space-y-4">{data.right.map(([title,body])=><section key={title}><h3 className="text-xs font-bold text-slate-800">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{body}</p></section>)}</div>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4"><p className="text-xs font-bold text-indigo-900">İFŞA ŞİKAYETVAR</p><p className="mt-1 text-xs leading-5 text-indigo-800">Şeffaf, anlaşılır ve güvenli bir kullanıcı deneyimi için buradayız.</p><Link href="/iletisim" className="mt-3 inline-flex text-xs font-bold text-indigo-800 underline">Bize ulaşın</Link></div>
          </div>
        </aside>
      </div>
      <div className="mx-auto mt-5 grid max-w-3xl gap-3 sm:grid-cols-2 xl:hidden">
        <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="text-sm font-extrabold">{data.leftTitle}</h2><nav className="mt-2 flex flex-wrap gap-2">{data.left.map(([label,href])=><Link key={href} href={href} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">{label}</Link>)}</nav></section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="text-sm font-extrabold">{data.rightTitle}</h2><div className="mt-2 space-y-2">{data.right.map(([title,body])=><p key={title} className="text-xs leading-5 text-slate-600"><b className="text-slate-800">{title}:</b> {body}</p>)}</div></section>
      </div>
      <AdSlot slot={`${page}-bottom` as "contact-bottom" | "help-bottom" | "legal-bottom" | "packages-bottom"} />
    </div>
  );
}
