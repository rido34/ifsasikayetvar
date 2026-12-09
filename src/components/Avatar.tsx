import type { AvatarStyle } from "@/lib/author";

const TONES: Record<AvatarStyle | "anon", { bg: string; fg: string; hair: string }> = {
  notr: { bg: "#e2e8f0", fg: "#94a3b8", hair: "#94a3b8" },
  anon: { bg: "#e2e8f0", fg: "#a8b3c4", hair: "#a8b3c4" },
  bay: { bg: "#dbeafe", fg: "#7aa2e3", hair: "#3b6fc4" },
  bayan: { bg: "#fce7f3", fg: "#e79ac0", hair: "#c2538b" },
};

/** Profil fotoğrafı (varsa) ya da otomatik üretilen nötr siluet. `anon`: anonim üye (her zaman nötr siluet). */
export default function Avatar({ avatarKey, style = "notr", anon = false, label, className = "h-10 w-10" }: { avatarKey?: string | null; style?: AvatarStyle; anon?: boolean; label?: string; className?: string }) {
  if (avatarKey?.startsWith("demo-") && !anon) {
    return <img src={"/avatars/" + avatarKey} alt={label ?? "Sanal örnek profil görseli"} loading="lazy" width={64} height={64} className={`${className} shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover`} />;
  }
  if (avatarKey && !anon) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/avatar/${avatarKey}`} alt={label ?? "Profil fotoğrafı"} loading="lazy" width={64} height={64} className={`${className} shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover`} />
    );
  }
  const t = TONES[anon ? "anon" : style];
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={label ?? (anon ? "Anonim üye" : "Varsayılan profil görseli")} className={`${className} shrink-0 rounded-full`} data-testid="avatar-default" data-style={anon ? "anon" : style}>
      <rect width="64" height="64" fill={t.bg} />
      {!anon && style === "bayan" && <path d="M18 29c0-10 6-18 14-18s14 8 14 18v13c0 3-3 5-6 4V32H24v14c-3 1-6-1-6-4z" fill={t.hair} />}
      <path d="M10 66c0-13 10-21 22-21s22 8 22 21z" fill={t.fg} />
      <circle cx="32" cy="27" r="11" fill={t.fg} />
      {!anon && style === "bay" && <path d="M20.5 25c0-8 5-13.5 11.5-13.5S43.500 17 43.500 25c-4-3.500-8-5-11.500-5s-7.500 1.500-11.500 5z" fill={t.hair} />}
    </svg>
  );
}
