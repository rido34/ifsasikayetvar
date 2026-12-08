import type { ReactNode } from "react";
import { SOCIAL_LINKS } from "@/config/site";

const ICONS: Record<(typeof SOCIAL_LINKS)[number]["name"], ReactNode> = {
  Instagram: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  ),
  YouTube: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
    </svg>
  ),
  "Facebook Sayfası": (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M14.5 8.5V6.8c0-.7.5-1.3 1.3-1.3H17V3h-2.2C12.3 3 11 4.5 11 6.8v1.7H9v2.7h2V21h3.2v-9.8h2.2l.6-2.7h-2.8z" />
    </svg>
  ),
  "Facebook Grubu": (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M16 11a3 3 0 1 0-2.9-3.8A4.4 4.4 0 0 1 14 10c0 .4-.1.7-.2 1H16ZM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-2.7 0-6 1.3-6 3.5V19h12v-2.5C14 14.3 10.7 13 8 13Zm8 .1-1 .1c1.8.8 3 1.9 3 3.3V19h4v-2.5c0-2.1-3.2-3.4-6-3.4Z" />
    </svg>
  ),
  TikTok: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M19.6 7.2a6.7 6.7 0 0 1-4.1-1.4v8.1a6.1 6.1 0 1 1-5.3-6v3.3a2.8 2.8 0 1 0 2 2.7V2h3.3c.2 2.1 1.7 3.8 4.1 4.1v1.1Z" />
    </svg>
  ),
};

export default function SocialLinks({ className = "", showLabels = false }: { className?: string; showLabels?: boolean }) {
  return (
    <ul className={`flex items-center gap-2 ${className}`.trim()} data-testid="social-links">
      {SOCIAL_LINKS.map((s) => (
        <li key={s.name}>
          <a
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.name} (yeni sekmede açılır)`}
            className={showLabels ? "inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/20" : "grid h-10 w-10 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"}
          >
            {ICONS[s.name]}\n            {showLabels && <span>{s.name}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
