import Link from "next/link";
import Avatar from "./Avatar";
import BlueTick from "./BlueTick";
import { publicAuthor, type AuthorUser } from "@/lib/author";

/** Avatar + ad. Anonimse "Anonim Üye" (fotoğraf/ad/bağlantı yok); değilse maskeli ad ve herkese açık profil bağlantısı. */
export default function Author({ user, anonymous, size = "h-6 w-6", nameClass = "", suffix }: { user: AuthorUser; anonymous?: boolean | null; size?: string; nameClass?: string; suffix?: React.ReactNode }) {
  const a = publicAuthor(user, anonymous);
  const inner = (
    <>
      <Avatar avatarKey={a.avatarKey} style={a.style} anon={a.anon} className={size} label="" />
      <span className={nameClass}>{a.name}</span>
      {a.verified && <BlueTick className="h-[1.05em] w-[1.05em]" />}
    </>
  );
  return (
    <span className="inline-flex items-center gap-1.5" data-testid="author" data-anon={a.anon ? "1" : "0"}>
      {a.id ? <Link href={`/uye/${a.id}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">{inner}</Link> : inner}
      {suffix}
    </span>
  );
}
