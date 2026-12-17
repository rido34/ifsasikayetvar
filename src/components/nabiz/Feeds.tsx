"use client";
import Link from "next/link";
import { useNabiz } from "./NabizProvider";
import type { NabizItem } from "@/lib/rawdb";

export function rel(iso: string, now: number) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return "az önce";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} sa önce`;
  const g = Math.floor(h / 24);
  if (g < 30) return `${g} gün önce`;
  return `${Math.floor(g / 30)} ay önce`;
}

function Stars({ n }: { n: number }) {
  return (
    <span className="text-amber-500" aria-label={`${n} / 5 puan`}>
      {"★".repeat(n)}<span className="text-slate-300">{"★".repeat(5 - n)}</span>
    </span>
  );
}

function Row({ i, kind, isNew, now, dark }: { i: NabizItem; kind: "n" | "r"; isNew: boolean; now: number; dark?: boolean }) {
  const rail = kind === "n" ? "bg-amber-400" : "bg-teal-400";
  return (
    <li className={`nabiz-row ${isNew ? "nabiz-new" : ""}`}>
      <div className="nabiz-row-inner">
        <div className="relative flex gap-3 pb-4 pl-1">
          <span className="relative mt-1.5 flex h-3 w-3 shrink-0">
            {isNew && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${rail}`} />}
            <span className={`relative inline-flex h-3 w-3 rounded-full ${rail}`} />
          </span>
          <div className="min-w-0 flex-1">
            <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] ${dark ? "text-slate-400" : "text-slate-500"}`}>
              <Link href={`/firma/${i.companySlug}`} className={`font-bold hover:underline ${dark ? "text-slate-200" : "text-slate-800"}`}>{i.company}</Link>
              <span>{i.icon} {i.category}</span>
              <span className="ml-auto tabular-nums" suppressHydrationWarning>{rel(i.at, now)}</span>
            </div>
            <Link href={`/sikayet/${i.id}`} className={`mt-0.5 block text-sm font-semibold leading-snug hover:underline ${dark ? "text-white" : "text-slate-900"}`}>{i.title}</Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
              {!i.isSample && i.meTooCount > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">🙋 {i.meTooCount}</span>}
              {i.isSample ? (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 font-semibold text-violet-800">Temsili örnek · Yapay zekâ içeriği</span>
              ) : i.resolved ? (
                <>
                  <span className="rounded-full bg-teal-100 px-2 py-0.5 font-bold text-teal-800">✓ Çözüldü</span>
                  <span className={dark ? "text-slate-400" : "text-slate-500"}>{i.days === 0 ? "aynı gün içinde" : i.days != null ? `${i.days} günde` : ""}</span>
                  {i.rating != null && <Stars n={i.rating} />}
                </>
              ) : i.answered ? (
                <span className="rounded-full bg-sky-100 px-2 py-0.5 font-semibold text-sky-800">Firma Yanıtladı</span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Takipte</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

function Empty({ icon, title, text, href, cta, dark }: { icon: string; title: string; text: string; href?: string; cta?: string; dark?: boolean }) {
  return (
    <div className={`rounded-2xl border border-dashed p-6 text-center ${dark ? "border-white/20 text-slate-300" : "border-slate-300 bg-white/60 text-slate-600"}`}>
      <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-rose-200 text-2xl">{icon}</div>
      <p className={`font-bold ${dark ? "text-white" : "text-slate-900"}`}>{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm">{text}</p>
      {href && <Link href={href} className="mt-3 inline-block rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700">{cta}</Link>}
    </div>
  );
}

export function NewestFeed({ dark }: { dark?: boolean }) {
  const { data, fresh, now } = useNabiz();
  const latest = data.newest.slice(0, 4);
  if (!latest.length)
    return <Empty dark={dark} icon="🌅" title="Henüz canlı akış kaydı yok" text="Onaylanan ilk şikâyet burada görünecek. Bir sorun yaşadıysan paylaşabilirsin." href="/sikayet-yaz" cta="Şikâyet yaz" />;
  return (
    <ul className="relative before:absolute before:bottom-3 before:left-[0.65rem] before:top-3 before:w-px before:bg-slate-300/60" data-testid="feed-new">
      {latest.map((i) => <Row key={i.id} i={i} kind="n" isNew={fresh.has("n:" + i.id)} now={now} dark={dark} />)}
    </ul>
  );
}

export function ResolvedFeed({ dark }: { dark?: boolean }) {
  const { data, fresh, now } = useNabiz();
  if (!data.resolved.length)
    return <Empty dark={dark} icon="🌱" title="Henüz çözüm kaydı yok" text="Çözüldüğü onaylanan şikâyetler, çözüm süresi ve varsa puanıyla burada listelenecek." />;
  return (
    <ul className="relative before:absolute before:bottom-3 before:left-[0.65rem] before:top-3 before:w-px before:bg-slate-300/60" data-testid="feed-resolved">
      {data.resolved.map((i) => <Row key={i.id} i={i} kind="r" isNew={fresh.has("r:" + i.id)} now={now} dark={dark} />)}
    </ul>
  );
}

export function LivePill({ dark }: { dark?: boolean }) {
  const { online, paused, now, data } = useNabiz();
  const t = new Date(now).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Istanbul" });
  void data;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${dark ? "bg-white/10 text-slate-200" : "bg-slate-900/5 text-slate-600"}`} suppressHydrationWarning>
      <span className="relative flex h-2 w-2">
        {online && !paused && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${online && !paused ? "bg-rose-500" : "bg-slate-400"}`} />
      </span>
      {paused ? "durduruldu" : online ? "canlı" : "yeniden bağlanıyor…"} <span className="font-medium opacity-70 tabular-nums">{t}</span>
    </span>
  );
}
