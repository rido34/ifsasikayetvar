"use client";

import { useState } from "react";
import { saveAdSlot } from "@/app/actions/ads";
import { normalizeAdMediaUrl } from "@/lib/ad-media";

type Slot = { id: string; title: string; note: string; data: { title?: string; bodyText?: string; buttonText?: string; fontFamily?: string; textAnimation?: string; background?: string; cornerRadius?: number; duration?: number; alignment?: string; fit?: string; desktopSize?: string; mobileSize?: string; imageUrl?: string; videoUrl?: string; targetUrl?: string; mediaType?: string; frameColor?: string; frameStyle?: string; animation?: string; enabled?: boolean; startAt?: string | null; endAt?: string | null } };

export default function AdminAdsForm({ slots }: { slots: Slot[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function upload(file: File, slot: string, form: HTMLFormElement, kind: "image" | "video") {
    if (!file) return;
    const limit = kind === "video" ? 25 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > limit) { setMessage(kind === "video" ? "Video en fazla 25 MB olabilir." : "Görsel en fazla 5 MB olabilir."); return; }
    setBusy(slot); setMessage("");
    try {
      const body = new FormData(); body.set("file", file);
      const endpoint = kind === "video" ? "/api/admin/reklam-video-yukle" : "/api/admin/reklam-yukle";
      const response = await fetch(endpoint, { method: "POST", body });
      const result = await response.json() as { error?: string; url?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "Dosya yüklenemedi.");
      const field = form.elements.namedItem(kind === "video" ? "videoUrl" : "imageUrl") as HTMLInputElement;
      field.value = result.url;
      const typeField = form.querySelector('select[name="mediaType"]') as HTMLSelectElement | null;
      if (typeField) typeField.value = kind;
      const preview = form.querySelector(kind === "video" ? "video[data-ad-preview]" : "img[data-ad-preview]") as HTMLVideoElement | HTMLImageElement | null;
      if (preview) {
        if (preview instanceof HTMLVideoElement) { preview.src = result.url; preview.hidden = false; preview.load(); }
        else { preview.src = result.url; preview.hidden = false; }
      }
      setMessage(kind === "video" ? "Video yüklendi. Kaydettiğinde reklamda yayınlanacak." : "Görsel yüklendi. Kaydettiğinde reklamda yayınlanacak.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Yükleme başarısız."); }
    finally { setBusy(null); }
  }

  return <div className="mt-6 grid gap-5 lg:grid-cols-2">
    {slots.map(slot => <form key={slot.id} action={saveAdSlot} className="card space-y-4 p-5">
      <input type="hidden" name="slot" value={slot.id} />
      <div><div className="flex items-center justify-between gap-2"><h2 className="font-extrabold">{slot.title}</h2><span className={slot.data.enabled ? "rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700" : "rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500"}>{slot.data.enabled ? "Yayında" : "Pasif"}</span></div><p className="mt-1 text-xs text-slate-500">{slot.note}</p></div>
      <label className="block text-sm font-semibold">Reklam başlığı<input className="input mt-1" name="title" maxLength={80} defaultValue={slot.data.title || ""} placeholder="Örn. Sponsorlu içerik" /></label>
      <label className="block text-sm font-semibold">Reklam türü<select className="input mt-1" name="mediaType" defaultValue={slot.data.mediaType || "image"}><option value="image">Görsel reklam</option><option value="video">Video reklam</option><option value="text">Metin reklamı</option><option value="combined">Görsel + metin</option></select></label>
      <label className="block text-sm font-semibold">Reklam metni<input className="input mt-1" name="bodyText" maxLength={240} defaultValue={slot.data.bodyText || ""} placeholder="Kısa tanıtım metni (isteğe bağlı)" /></label>
      <details className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <summary className="cursor-pointer text-sm font-extrabold text-slate-800">Gelişmiş tasarım ayarları <span className="font-normal text-slate-500">· İsteğe bağlı</span></summary>
        <div className="mt-4 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold">Buton yazısı<input className="input mt-1" name="buttonText" maxLength={32} defaultValue={slot.data.buttonText || "İncele"} /></label><label className="block text-sm font-semibold">Yazı tipi<select className="input mt-1" name="fontFamily" defaultValue={slot.data.fontFamily || "system"}><option value="system">Modern</option><option value="sans">Sans</option><option value="serif">Serif</option><option value="mono">Mono</option></select></label></div>
      <div className="grid gap-3 sm:grid-cols-3"><label className="block text-sm font-semibold">Metin animasyonu<select className="input mt-1" name="textAnimation" defaultValue={slot.data.textAnimation || "none"}><option value="none">Kapalı</option><option value="fade">Yumuşak giriş</option><option value="slide">Kayarak giriş</option><option value="type">Harf harf</option></select></label><label className="block text-sm font-semibold">Arka plan<select className="input mt-1" name="background" defaultValue={slot.data.background || "dark"}><option value="dark">Siyah</option><option value="light">Beyaz</option><option value="red">Kırmızı</option><option value="gold">Altın</option><option value="transparent">Şeffaf</option></select></label><label className="block text-sm font-semibold">Metin hizası<select className="input mt-1" name="alignment" defaultValue={slot.data.alignment || "center"}><option value="left">Sol</option><option value="center">Orta</option><option value="right">Sağ</option></select></label></div>
      <div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold">Köşe yuvarlaklığı<select className="input mt-1" name="cornerRadius" defaultValue={String(slot.data.cornerRadius || 16)}><option value="8">8 px</option><option value="12">12 px</option><option value="16">16 px</option><option value="24">24 px</option></select></label><label className="block text-sm font-semibold">Görsel sığdırma<select className="input mt-1" name="fit" defaultValue={slot.data.fit || "contain"}><option value="contain">Tamamını göster</option><option value="cover">Alanı kapla</option></select></label></div>
      <div className="grid gap-3 sm:grid-cols-3"><label className="block text-sm font-semibold">Animasyon süresi<select className="input mt-1" name="duration" defaultValue={String(slot.data.duration || 5)}><option value="3">3 saniye</option><option value="5">5 saniye</option><option value="10">10 saniye</option></select></label><label className="block text-sm font-semibold">Masaüstü ölçüsü<select className="input mt-1" name="desktopSize" defaultValue={slot.data.desktopSize || "970x120"}><option value="970x120">970 × 120</option><option value="728x90">728 × 90</option><option value="300x600">300 × 600</option><option value="300x250">300 × 250</option></select></label><label className="block text-sm font-semibold">Mobil ölçüsü<select className="input mt-1" name="mobileSize" defaultValue={slot.data.mobileSize || "320x100"}><option value="320x100">320 × 100</option><option value="300x250">300 × 250</option></select></label></div>
        </div>
      </details>
      <div className="space-y-2 rounded-xl border border-slate-200 p-3">
        <label className="block text-sm font-semibold">Görsel yükle <span className="font-normal text-slate-400">(JPG, PNG, WEBP · 5 MB)</span></label>
        <input className="block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy === slot.id} onChange={e => { const f = e.currentTarget.files?.[0]; if (f) void upload(f, slot.id, e.currentTarget.form!, "image"); }} />
        <img data-ad-preview src={normalizeAdMediaUrl(slot.data.imageUrl)} alt="Reklam görseli önizlemesi" hidden={!slot.data.imageUrl} className="max-h-36 w-full rounded-xl border border-slate-200 object-contain" />
        <input className="input" name="imageUrl" type="url" defaultValue={normalizeAdMediaUrl(slot.data.imageUrl)} placeholder="Görsel yükleyince otomatik dolar" />
      </div>
      <div className="space-y-2 rounded-xl border border-slate-200 p-3">
        <label className="block text-sm font-semibold">Video yükle <span className="font-normal text-slate-400">(MP4, MOV, WEBM · 25 MB)</span></label>
        <input className="block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm" type="file" accept="video/mp4,video/quicktime,video/webm" disabled={busy === slot.id} onChange={e => { const f = e.currentTarget.files?.[0]; if (f) void upload(f, slot.id, e.currentTarget.form!, "video"); }} />
        <video data-ad-preview src={normalizeAdMediaUrl(slot.data.videoUrl)} controls muted playsInline preload="metadata" hidden={!slot.data.videoUrl} className="max-h-44 w-full rounded-xl border border-slate-200 bg-black" />
        <input className="input" name="videoUrl" type="url" defaultValue={normalizeAdMediaUrl(slot.data.videoUrl)} placeholder="Video yükleyince otomatik dolar" />
      </div>
      <label className="block text-sm font-semibold">Tıklanınca açılacak adres<input className="input mt-1" name="targetUrl" type="url" defaultValue={slot.data.targetUrl || ""} placeholder="https://reklamverenin-sitesi.com" /></label>
      <details className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <summary className="cursor-pointer text-sm font-extrabold text-slate-800">Çerçeve ve yayın takvimi</summary>
        <div className="mt-4 space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-semibold">Çerçeve rengi<select className="input mt-1" name="frameColor" defaultValue={slot.data.frameColor || "gold"}><option value="gold">Altın</option><option value="red">Kırmızı</option><option value="blue">Mavi</option><option value="violet">Mor</option><option value="teal">Turkuaz</option></select></label>
        <label className="block text-sm font-semibold">Çerçeve<select className="input mt-1" name="frameStyle" defaultValue={slot.data.frameStyle || "glow"}><option value="glow">Işıklı</option><option value="solid">Düz</option><option value="double">Çift çizgi</option></select></label>
        <label className="block text-sm font-semibold">Animasyon<select className="input mt-1" name="animation" defaultValue={slot.data.animation || "soft"}><option value="soft">Yumuşak ışık</option><option value="shine">Parlama</option><option value="pulse">Nefes efekti</option><option value="none">Kapalı</option></select></label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Yayın başlangıcı<input className="input mt-1" type="datetime-local" name="startAt" defaultValue={slot.data.startAt ? new Date(slot.data.startAt).toISOString().slice(0,16) : ""} /><span className="text-xs font-normal text-slate-400">Boş bırakılırsa hemen başlar.</span></label>
        <label className="block text-sm font-semibold">Yayın bitişi<input className="input mt-1" type="datetime-local" name="endAt" defaultValue={slot.data.endAt ? new Date(slot.data.endAt).toISOString().slice(0,16) : ""} /><span className="text-xs font-normal text-slate-400">Boş bırakılırsa süresiz yayınlanır.</span></label>
      </div>
        </div>
      </details>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="enabled" defaultChecked={!!slot.data.enabled} /> Bu reklamı yayınla</label>
      <button className="btn-primary w-full" disabled={busy === slot.id}>{busy === slot.id ? "Dosya yükleniyor…" : "Reklamı kaydet ve yayınla"}</button>
    </form>)}
    {message && <p role="status" className="lg:col-span-2 rounded-xl bg-indigo-50 p-3 text-sm font-semibold text-indigo-800">{message}</p>}
  </div>;
}
