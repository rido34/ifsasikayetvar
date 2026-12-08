"use client";
import { useEffect, useState } from "react";

// Paylaşım düğmeleri: cihazın paylaşım menüsü (Web Share API, destekleyen tarayıcılarda), WhatsApp, Facebook, X, Telegram
// (yeni sekmede bağlantı) + bağlantıyı kopyala. Çerez/izleyici yok; metinlere asla şikayetçi adı konmaz (çağıran sağlar).
export default function ShareButtons({ url, text, title, label = "Paylaş" }: { url: string; text: string; title?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => { setNative(typeof navigator !== "undefined" && typeof navigator.share === "function"); }, []);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  const items = [
    { name: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, color: "hover:border-[#25D366] hover:text-[#128C7E]", icon: <path d="M12 3.2a8.7 8.7 0 0 0-7.5 13.1L3.3 20.7l4.5-1.2A8.7 8.7 0 1 0 12 3.2Zm0 1.6a7.1 7.1 0 1 1-3.7 13.2l-.3-.2-2.4.6.7-2.3-.2-.3A7.1 7.1 0 0 1 12 4.8Zm-2.6 3.3c-.2 0-.4 0-.6.3-.2.3-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.6 2.5 3.9 3.4 1.9.7 2.3.6 2.7.5.4 0 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.4-.2-1.4-.7c-.2-.1-.4-.1-.5.1l-.6.8c-.1.2-.3.2-.5.1-.9-.4-1.7-1-2.3-1.9-.1-.2 0-.3.1-.4l.4-.5.2-.4v-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4Z" /> },
    { name: "X", href: `https://twitter.com/intent/tweet?text=${t}&url=${u}`, color: "hover:border-slate-900 hover:text-slate-900", icon: <path d="M17.8 4h2.9l-6.3 7.2L21.8 20h-5.8l-4.5-5.9L6.3 20H3.4l6.7-7.7L3 4h5.9l4.1 5.4L17.8 4Zm-1 14.3h1.6L7.9 5.6H6.2l10.6 12.7Z" /> },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, color: "hover:border-[#1877F2] hover:text-[#1877F2]", icon: <path d="M14.5 8.5V6.8c0-.7.5-1.3 1.3-1.3H17V3h-2.2C12.3 3 11 4.5 11 6.8v1.7H9v2.7h2V21h3.2v-9.8h2.2l.6-2.7h-2.8z" /> },
    { name: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}`, color: "hover:border-[#229ED9] hover:text-[#229ED9]", icon: <path d="M20.7 4.3 2.9 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.7 5.4c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.2-2.1 4.6 3.4c.8.5 1.4.2 1.6-.8l3-14.1c.3-1.2-.5-1.8-1.5-1.4Zm-3 3.4-8.4 7.6-.3 3.4-1.4-4.5 9.6-6c.4-.3.8-.1.5.5Z" /> },
  ];
  const cls = "inline-flex h-10 items-center gap-2 rounded-full border border-slate-200 px-3 text-sm font-semibold text-slate-600 transition";
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="share-buttons">
      <span className="mr-1 text-sm font-semibold text-slate-500">{label}:</span>
      {native && (
        <button type="button" onClick={() => navigator.share({ title: title ?? text, text, url }).catch(() => {})} className={`${cls} border-brand-600 bg-brand-600 text-white hover:bg-brand-700`} data-testid="share-native">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
          Paylaş…
        </button>
      )}
      {items.map((i) => (
        <a key={i.name} href={i.href} target="_blank" rel="noopener noreferrer" aria-label={`${i.name} ile paylaş (yeni sekmede açılır)`} className={`${cls} ${i.color}`} data-testid={`share-${i.name.toLowerCase()}`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>{i.icon}</svg>
          <span className="hidden sm:inline">{i.name}</span>
        </a>
      ))}
      <button
        type="button"
        onClick={async () => {
          try { await navigator.clipboard.writeText(url); } catch {
            const el = document.createElement("textarea"); el.value = url; document.body.appendChild(el); el.select(); document.execCommand("copy"); el.remove();
          }
          setCopied(true); setTimeout(() => setCopied(false), 2000);
        }}
        className={`${cls} hover:border-brand-600 hover:text-brand-700`}
        aria-live="polite"
        data-testid="share-copy"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>
        {copied ? "Kopyalandı ✓" : "Linki kopyala"}
      </button>
    </div>
  );
}
