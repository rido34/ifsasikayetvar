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
  Facebook: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M14.5 8.5V6.8c0-.7.5-1.3 1.3-1.3H17V3h-2.2C12.3 3 11 4.5 11 6.8v1.7H9v2.7h2V21h3.2v-9.8h2.2l.6-2.7h-2.8z" />
    </svg>
  ),
};

export default function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex items-center gap-2 ${className}`.trim()} data-testid="social-links">
      {SOCIAL_LINKS.map((s) => (
        <li key={s.name}>
          <a
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${s.name} (yeni sekmede açılır)`}
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700"
          >
            {ICONS[s.name]}
          </a>
        </li>
      ))}
    </ul>
  );
}
