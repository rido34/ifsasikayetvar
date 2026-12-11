import Link from "next/link";

type Props = { placement?: "banner" | "rail" | "inline" };

const messages = [
  { eyebrow: "İFŞA ŞİKAYETVAR", title: "Sesini duyur.", body: "Tüketici deneyimlerini paylaş, gelişmeleri takip et.", href: "/", cta: "Platformu keşfet" },
  { eyebrow: "İFŞA TV", title: "Gündemi kaçırma.", body: "Yeni yayınları ve bilgilendirici içerikleri takip et.", href: "/tv", cta: "İFŞA TV'ye git" },
];

export default function FilmPromoAd({ placement = "banner" }: Props) {
  const item = placement === "rail" ? messages[0] : placement === "inline" ? messages[1] : messages[0];
  if (placement === "rail") return <aside aria-label="İFŞA tanıtımı" className="rounded-2xl border border-amber-300/20 bg-gradient-to-b from-[#29200f] to-[#11131b] p-4 shadow-lg shadow-black/20">
    <p className="text-[9px] font-black tracking-[.25em] text-amber-300">TANITIM · {item.eyebrow}</p>
    <h2 className="mt-3 text-lg font-black text-white">{item.title}</h2>
    <p className="mt-2 text-xs leading-5 text-slate-300">{item.body}</p>
    <Link href={item.href} className="mt-4 inline-flex w-full justify-center rounded-xl bg-amber-300 px-3 py-2.5 text-[11px] font-black text-[#241704] transition hover:bg-amber-200">{item.cta} ↗</Link>
  </aside>;
  return <aside aria-label="İFŞA tanıtım alanı" className={placement === "inline" ? "rounded-2xl border border-red-400/20 bg-gradient-to-r from-[#251017] to-[#17131b] p-4 sm:p-5" : "rounded-2xl border border-amber-300/25 bg-[radial-gradient(ellipse_at_85%_0%,rgba(245,158,11,.18),transparent_45%),linear-gradient(110deg,#21170e,#11131b)] p-4 shadow-lg shadow-black/20 sm:p-5"}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-[9px] font-black tracking-[.25em] text-amber-300">İFŞA'NIN DUYURUSU · {item.eyebrow}</p>
        <h2 className="mt-1 text-base font-black text-white sm:text-lg">{placement === "inline" ? messages[1].title : item.title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-300">{placement === "inline" ? messages[1].body : item.body}</p>
      </div>
      <Link href={placement === "inline" ? messages[1].href : item.href} className="shrink-0 rounded-xl bg-amber-300 px-4 py-2.5 text-[11px] font-black text-[#241704] transition hover:bg-amber-200">{placement === "inline" ? messages[1].cta : item.cta} ↗</Link>
    </div>
  </aside>;
}
