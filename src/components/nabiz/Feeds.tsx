"use client";
import Link from "next/link";
import { useNabiz } from "./NabizProvider";
import { useEffect, useState } from "react";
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
              ) : kind === "r" ? (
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

type SourceCase = { id: string; title: string; url: string; source: string; publishedAt: string | null; summary: string; kind: string };
type SourceCasePayload = { items?: SourceCase[] };

export function NewestFeed({ dark }: { dark?: boolean }) {
  const [cases, setCases] = useState<SourceCase[]>([]);
  useEffect(() => {
    let active = true;
    fetch("/api/gundem", { cache: "no-store" }).then((r) => r.ok ? r.json() as Promise<SourceCasePayload> : null)
      .then((payload: SourceCasePayload | null) => { if (active && payload?.items) setCases(payload.items.filter((item) => item.kind === "kaynakli-vaka").slice(0, 10)); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const { data, fresh, now } = useNabiz();
  if (!data.newest.length && !cases.length)
    return <Empty dark={dark} icon="🌅" title="Henüz ortalık sessiz" text="Yayına giren ilk şikayet burada belirecek. İlk sesi sen ver." href="/sikayet-yaz" cta="Şikayet yaz" />;
  return (
    <ul className="relative before:absolute before:bottom-3 before:left-[0.65rem] before:top-3 before:w-px before:bg-slate-300/60" data-testid="feed-new">
      {data.newest.map((i) => <Row key={i.id} i={i} kind="n" isNew={fresh.has("n:" + i.id)} now={now} dark={dark} />)}
      {cases.map((item) => <li key={item.id} className="nabiz-row"><div className="nabiz-row-inner"><div className="relative flex gap-3 pb-4 pl-1"><span className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-sky-400" /><div className="min-w-0 flex-1"><div className={`flex flex-wrap items-center gap-2 text-[11px] ${dark ? "text-slate-400" : "text-slate-500"}`}><span className="font-bold text-sky-500">Kaynaklı tüketici vakası</span><span>{item.source}</span></div><a href={item.url} target="_blank" rel="noreferrer" className={`mt-0.5 block text-sm font-semibold leading-snug hover:underline ${dark ? "text-white" : "text-slate-900"}`}>{item.title}</a><p className={`mt-1 text-xs leading-5 ${dark ? "text-slate-300" : "text-slate-600"}`}>{item.summary}</p><p className={`mt-1 text-[10px] font-semibold ${dark ? "text-sky-300" : "text-sky-700"}`}>Kamuya açık haber/karar kaynağından derlenmiştir · Kullanıcı gönderisi değildir</p></div></div></div></li>)}
    </ul>
  );
}

export function ResolvedFeed({ dark }: { dark?: boolean }) {
  const { data, fresh, now } = useNabiz();
  if (!data.resolved.length)
    return <Empty dark={dark} icon="🌱" title="İlk mutlu son bekleniyor" text="Bir şikayet çözüldüğünde burada, kaç günde kapandığı ve verilen puanla birlikte görünecek." />;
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
