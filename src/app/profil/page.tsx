import BlueTick, { VerifiedBadge } from "@/components/BlueTick";
import { RING_COLORS, REMINDERS_PER_MONTH, canFeatureThisMonth, isVerified, monthStartTR, nextMonthStartTR, remindersLeft } from "@/lib/verified";
import { badgeStats, getPriceTl } from "@/lib/verified-server";
import { loadPlans } from "@/lib/plans-server";
import PackagePromo from "@/components/PackagePromo";
import { BADGES, SHOWCASE_MAX, earnedBadges, parseShowcase } from "@/lib/badges";
import { ProfileCover, RingWrap, Showcase } from "@/components/ProfileExtras";
import CoverUpload from "@/components/forms/CoverUpload";
import { featureComplaint, remindFirm, updateVerifiedProfile } from "@/app/actions/mavitik";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import LogoutForm from "@/components/LogoutForm";
import { setNotifyEmail } from "@/app/actions/auth";
import { mailEnabled } from "@/lib/mail";
import { STATUS_LABEL, timeAgo } from "@/lib/util";
import Avatar from "@/components/Avatar";
import AvatarUpload from "@/components/forms/AvatarUpload";
import { updatePhone, updateProfile } from "@/app/actions/profile";
import { formatTrMobile } from "@/lib/phone";
import { AVATAR_STYLE_LABEL, AVATAR_STYLES, BIO_MAX, isAvatarStyle } from "@/lib/author";
import { uploadsEnabled } from "@/lib/storage";
import { appUrl, SITE_NAME } from "@/config/site";
import ShareButtons from "@/components/ShareButtons";
import { maskName } from "@/lib/author";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profilim" };

const badge: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800", APPROVED: "bg-brand-100 text-brand-700", REJECTED: "bg-rose-100 text-rose-700", REMOVED: "bg-slate-200 text-slate-600",
};

export default async function Profile({ searchParams }: { searchParams: Promise<{ yeni?: string; tercih?: string; profil?: string; telefon?: string; telefonHata?: string; ozellik?: string; ozellikHata?: string }> }) {
  const user = await requireUser("/profil");
  const { yeni, tercih, profil, telefon, telefonHata, ozellik, ozellikHata } = await searchParams;
  const style = isAvatarStyle(user.avatarStyle) ? user.avatarStyle : "notr";
  const [plans, blueTickPrice] = await Promise.all([loadPlans(), getPriceTl()]);
  const [notifications, complaints, claims] = await Promise.all([
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 15 }),
    db.complaint.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { company: true, replies: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true, isCompany: true } }, _count: { select: { replies: true } } } }),
    db.claimRequest.findMany({ where: { userId: user.id }, include: { company: true }, orderBy: { createdAt: "desc" } }),
  ]);
  // Mavi tik ayrıcalıklarının durumu (yalnızca aktif doğrulanmış üyede hesaplanır)
  const verified = isVerified(user.verifiedUntil);
  const nowD = new Date();
  const ids = complaints.map((c) => c.id);
  const [stats, companyReplied, firmAccounts, remindersUsed] = verified
    ? await Promise.all([
        badgeStats(user.id, user.createdAt, user.verifiedUntil),
        ids.length ? db.reply.findMany({ where: { complaintId: { in: ids }, isCompany: true }, select: { complaintId: true } }) : Promise.resolve([]),
        db.user.findMany({ where: { companyId: { in: [...new Set(complaints.map((c) => c.companyId))] } }, select: { companyId: true } }),
        db.firmReminder.count({ where: { userId: user.id, createdAt: { gte: monthStartTR() } } }),
      ])
    : [null, [], [], 0];
  const repliedSet = new Set(companyReplied.map((r) => r.complaintId));
  const firmSet = new Set(firmAccounts.map((f) => f.companyId));
  const canFeature = verified && canFeatureThisMonth(user.lastFeaturedAt);
  const earned = stats ? earnedBadges(stats) : [];
  const showcaseSel = stats ? parseShowcase(user.showcase, stats) : [];
  const dateTR = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" }).format(d);
  // Okunmamışlar bu görüntülemede vurgulanır, sonra okundu işaretlenir.
  if (notifications.some((n) => !n.readAt)) await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {yeni && <div className="mb-6 rounded-xl bg-brand-50 p-4 text-sm text-brand-800">✅ Şikayetin alındı! Moderatör onayından sonra yayınlanacak.</div>}
      <div className="card overflow-hidden">
        {verified && user.coverKey && <ProfileCover coverKey={user.coverKey} />}
        <div className={`flex flex-wrap gap-4 p-6 ${verified && user.coverKey ? "items-end pt-0" : "items-center"}`}>
        <span className={verified && user.coverKey ? "-mt-8" : ""}><RingWrap color={verified ? user.ringColor : null}><Avatar avatarKey={user.avatarKey} style={style} className="h-14 w-14" label="" /></RingWrap></span>
        <div className="flex-1">
          <h1 className="flex items-center gap-1.5 text-xl font-extrabold">{user.name}{isVerified(user.verifiedUntil) && <BlueTick className="h-5 w-5" />}</h1>
          <p className="text-sm text-slate-500">{user.email} {user.emailVerified ? "· ✔ doğrulandı" : <Link href="/dogrula-bekleniyor" className="text-amber-700">· doğrulanmadı</Link>}</p>
          {isVerified(user.verifiedUntil) && user.verifiedUntil ? (
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm" data-testid="profil-verified"><VerifiedBadge /> <span className="text-slate-600">{new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(user.verifiedUntil)} tarihine kadar · <Link href="/mavi-tik" className="font-semibold text-sky-700">Süreyi uzat</Link></span></p>
          ) : user.role !== "ADMIN" ? (
            <p className="mt-1 text-sm"><Link href="/mavi-tik" className="font-semibold text-sky-700" data-testid="profil-bluetick-link">Doğrulanmış üye ol (mavi tik)</Link></p>
          ) : null}
          {verified && <Showcase badges={showcaseSel} />}
          {user.company && <p className="mt-1 text-sm font-semibold text-brand-700">İşletme hesabı: {user.company.name}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/sikayet-yaz" className="btn-primary">Yeni şikayet</Link>
          <LogoutForm buttonClassName="btn-outline" />
        </div>
        </div>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold" id="paketler">Paketler</h2>
      <PackagePromo plans={plans} blueTickPrice={blueTickPrice} />

      <h2 className="mb-3 mt-8 text-lg font-bold">Profil ayarları</h2>
      <section className="card space-y-5 p-5 text-sm" data-testid="profile-settings">
        {profil && <div className="rounded-xl bg-brand-50 p-3 text-brand-800">Profil ayarların kaydedildi.</div>}
        {uploadsEnabled() ? <AvatarUpload avatarKey={user.avatarKey} style={style} /> : <p className="text-slate-500">Fotoğraf yükleme şu an kapalı.</p>}
        <form action={updateProfile} className="space-y-5">
          <div>
            <label className="label" htmlFor="bio">Hakkımda <span className="font-normal text-slate-400">(en çok {BIO_MAX} karakter)</span></label>
            <textarea id="bio" name="bio" rows={4} maxLength={BIO_MAX} defaultValue={user.bio ?? ""} placeholder="Kendini kısaca tanıt. Telefon, e-posta gibi kişisel bilgileri yazma; otomatik gizlenir." className="input" />
          </div>
          <fieldset>
            <legend className="label">Fotoğrafım yoksa görünecek avatar</legend>
            <div className="flex flex-wrap gap-3">
              {AVATAR_STYLES.map((st) => (
                <label key={st} className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-slate-200 p-2 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                  <Avatar style={st} className="h-12 w-12" label="" />
                  <span className="flex items-center gap-1 text-xs font-semibold"><input type="radio" name="avatarStyle" value={st} defaultChecked={style === st} /> {AVATAR_STYLE_LABEL[st]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3" data-testid="anonymous-default">
            <input type="checkbox" name="anonymousDefault" defaultChecked={!!user.anonymousDefault} className="mt-0.5 h-4 w-4" />
            <span><b>Tüm paylaşımlarımı varsayılan olarak anonim yap</b><span className="block text-xs text-slate-500">Yeni şikayet ve yorumlarda “Anonim paylaş” kutusu baştan işaretli gelir; her paylaşımda değiştirebilirsin. Mevcut paylaşımların değişmez.</span></span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn-primary">Kaydet</button>
            {user.role !== "ADMIN" && <Link href={`/uye/${user.id}`} className="text-brand-700">Herkese açık profilimi gör →</Link>}
          </div>
        </form>
        {user.role !== "ADMIN" && (
          <div className="mt-4 border-t border-slate-100 pt-4" data-testid="profile-share">
            <ShareButtons url={`${appUrl()}/uye/${user.id}`} text={`${maskName(user.name)} - ${SITE_NAME} profili`} label="Profilimi paylaş" />
            <p className="mt-1 text-xs text-slate-500">Herkese açık profilinde anonim paylaşımların görünmez.</p>
          </div>
        )}
      </section>

      {verified && stats && (
        <>
          <h2 id="ayricaliklar" className="mb-3 mt-8 flex items-center gap-2 text-lg font-bold"><BlueTick className="h-5 w-5" title="" /> Doğrulanmış üye ayrıcalıkları</h2>
          <section className="card space-y-5 p-5 text-sm" data-testid="verified-perks">
            {ozellik && <div className="rounded-xl bg-brand-50 p-3 text-brand-800" data-testid="perk-ok">{ozellik}</div>}
            {ozellikHata && <div className="rounded-xl bg-rose-50 p-3 text-rose-700" data-testid="perk-err">{ozellikHata}</div>}
            <div className="grid gap-3 sm:grid-cols-3" data-testid="perk-quota">
              <div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Öne çıkarma (bu ay)</div><div className="font-bold">{canFeature ? "1 hakkın var" : `Kullanıldı · yenilenme ${dateTR(nextMonthStartTR())}`}</div></div>
              <div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Firma hatırlatma (bu ay)</div><div className="font-bold">{remindersLeft(remindersUsed)} / {REMINDERS_PER_MONTH} hakkın var</div></div>
              <div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Öncelikli destek</div><Link href="/destek" className="font-bold text-sky-700">Mesaj gönder →</Link></div>
            </div>
            {uploadsEnabled() && <CoverUpload coverKey={user.coverKey} />}
            <form action={updateVerifiedProfile} className="space-y-4" data-testid="perk-form">
              <fieldset>
                <legend className="label">Avatar halkası rengi</legend>
                <div className="flex flex-wrap gap-2">
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold has-[:checked]:border-slate-900"><input type="radio" name="ringColor" value="" defaultChecked={!user.ringColor} /> Yok</label>
                  {Object.entries(RING_COLORS).map(([k, v]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold has-[:checked]:border-slate-900">
                      <input type="radio" name="ringColor" value={k} defaultChecked={user.ringColor === k} /><span className="h-3.5 w-3.5 rounded-full" style={{ background: v.hex }} /> {v.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="label">Rozet vitrini <span className="font-normal text-slate-400">(en çok {SHOWCASE_MAX} rozet seç; profilinde herkese görünür)</span></legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {BADGES.map((b) => {
                    const has = earned.some((e) => e.id === b.id);
                    return (
                      <label key={b.id} className={`flex items-start gap-2 rounded-xl border p-2.5 ${has ? "cursor-pointer border-slate-200 has-[:checked]:border-sky-500 has-[:checked]:bg-sky-50" : "border-dashed border-slate-200 opacity-60"}`}>
                        <input type="checkbox" name="showcase" value={b.id} disabled={!has} defaultChecked={showcaseSel.some((x) => x.id === b.id)} className="mt-0.5" />
                        <span><b>{b.icon} {b.label}</b><span className="block text-xs text-slate-500">{has ? b.hint : `Kilitli: ${b.hint}`}</span></span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-1 text-xs text-slate-500">Anonim paylaşımların hiçbir rozete sayılmaz.</p>
              </fieldset>
              <button className="btn-primary">Özel profili kaydet</button>
            </form>
          </section>
        </>
      )}

      <h2 id="telefon" className="mb-3 mt-8 text-lg font-bold">Telefon numaram</h2>
      <form action={updatePhone} className="card space-y-3 p-5 text-sm" data-testid="phone-form">
        {telefon && <div className="rounded-xl bg-brand-50 p-3 text-brand-800">Telefon numaran kaydedildi.</div>}
        {telefonHata && <div className="rounded-xl bg-rose-50 p-3 text-rose-700" data-testid="phone-error">{telefonHata}</div>}
        {!user.phone && <p className="rounded-xl bg-slate-50 p-3 text-slate-600" data-testid="phone-hint">💡 İstersen cep telefonunu ekleyebilirsin (isteğe bağlı). Hesabını kurtarmamız veya şikayetinle ilgili sana ulaşmamız gerektiğinde işe yarar.</p>}
        <div>
          <label className="label" htmlFor="phone">Cep telefonu <span className="font-normal text-slate-400">(isteğe bağlı, yalnızca sen ve yöneticiler görür)</span></label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} defaultValue={formatTrMobile(user.phone)} placeholder="05XX XXX XX XX" className="input" />
          <p className="mt-1 text-xs text-slate-500">🔒 KVKK: Numaran hiçbir zaman herkese açık gösterilmez. Silmek için alanı boşaltıp kaydet.</p>
        </div>
        <button className="btn-outline">Telefonu kaydet</button>
      </form>

      <h2 className="mb-3 mt-8 text-lg font-bold">Bildirimler</h2>
      <div className="card divide-y divide-slate-100" data-testid="notifications">
        {notifications.map((n) => (
          n.type === "ME_TOO" ? (
            <Link key={n.id} href={n.link || "/profil"} className={`block border-l-4 border-amber-400 p-4 hover:bg-amber-50/60 ${n.readAt ? "" : "bg-amber-50"}`} data-testid="metoo-notice">
              <div className="text-sm font-semibold">{!n.readAt && <span className="mr-1 text-amber-600">●</span>}🙋 {n.title}</div>
              <div className="text-sm text-slate-600">{n.body}</div>
              <div className="text-xs text-slate-400">{timeAgo(n.createdAt)}</div>
            </Link>
          ) : n.type.startsWith("BLUETICK_") ? (
            <Link key={n.id} href={n.link || "/mavi-tik"} className={`block border-l-4 border-sky-500 p-4 hover:bg-sky-50/60 ${n.readAt ? "" : "bg-sky-50"}`} data-testid="bluetick-notice">
              <div className="flex items-center gap-1.5 text-sm font-semibold">{!n.readAt && <span className="text-sky-600">●</span>}<BlueTick className="h-4 w-4" title="" />{n.title}</div>
              <div className="text-sm text-slate-600">{n.body}</div>
              <div className="text-xs text-slate-400">{timeAgo(n.createdAt)}</div>
            </Link>
          ) : n.type === "ANNOUNCEMENT" ? (
            <div key={n.id} className={`border-l-4 border-amber-400 p-4 ${n.readAt ? "bg-amber-50/40" : "bg-amber-50"}`} data-testid="announcement">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-amber-950">📣 Duyuru</span>
                {!n.readAt && <span className="text-amber-600">●</span>}<span>{n.title}</span>
              </div>
              <div className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">{n.body}</div>
              <div className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)} · {SITE_NAME} yönetimi</div>
            </div>
          ) : (
          <Link key={n.id} href={n.link || "/profil"} className={`block p-4 hover:bg-slate-50 ${n.readAt ? "" : "bg-brand-50/60"}`}>
            <div className="text-sm font-semibold">{!n.readAt && <span className="mr-1 text-brand-600">●</span>}{n.title}</div>
            <div className="text-sm text-slate-600">{n.body}</div>
            <div className="text-xs text-slate-400">{timeAgo(n.createdAt)}</div>
          </Link>
          )
        ))}
        {!notifications.length && <p className="p-6 text-sm text-slate-500">Henüz bildirim yok.</p>}
      </div>
      <form action={setNotifyEmail} className="card mt-3 flex flex-wrap items-center gap-3 p-4 text-sm" data-testid="notify-pref">
        <label className="flex items-center gap-2"><input type="checkbox" name="notifyEmail" defaultChecked={user.notifyEmail} /> Bildirimleri e-posta ile de al</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="announceEmail" defaultChecked={user.announceEmail !== false} data-testid="announce-email-pref" /> Duyuru mailleri al</label>
        <button className="btn-outline py-1.5">Kaydet</button>
        {tercih && <span className="text-brand-700">Tercihiniz kaydedildi.</span>}
        {!mailEnabled() && <span className="w-full text-xs text-amber-700">E-posta gönderimi şu an kapalı: bildirimler yalnızca burada görünür.</span>}
      </form>

      <h2 id="sikayetlerim" className="mb-3 mt-8 text-lg font-bold">Şikayetlerim ({complaints.length})</h2>
      {verified && ozellik && !ozellikHata && <div className="mb-3 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">{ozellik}</div>}
      {verified && ozellikHata && <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{ozellikHata}</div>}
      <div className="card divide-y divide-slate-100">
        {complaints.map((c) => {
          const featuredNow = !!c.featuredUntil && c.featuredUntil > nowD;
          const unanswered = c.status === "APPROVED" && !c.resolved && !repliedSet.has(c.id);
          return (
          <div key={c.id} className="p-4 hover:bg-slate-50/60" data-testid="my-complaint">
            <Link href={`/sikayet/${c.id}`} className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{c.title}</div>
                <div className="text-xs text-slate-400">{c.company.name} · {timeAgo(c.createdAt)} · {c._count.replies} cevap</div>
                {c.status === "REJECTED" && c.rejectReason && <div className="mt-1 text-xs text-rose-600">Ret sebebi: {c.rejectReason}</div>}
              </div>
              {featuredNow && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800" data-testid="my-featured">⭐ Öne çıkan · {dateTR(c.featuredUntil!)} tarihine kadar</span>}
              {c.resolved && <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">Çözüldü</span>}
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge[c.status]}`}>{STATUS_LABEL[c.status]}</span>
            </Link>
            <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2.5" data-testid="complaint-tracking">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">Şikâyet takip özeti</span>
                <span className="text-[11px] text-slate-500">
                  {c.replies[0] ? `Son hareket: ${timeAgo(c.replies[0].createdAt)}` : `Gönderim: ${timeAgo(c.createdAt)}`}
                </span>
              </div>
              <ol className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                <li className="flex items-center gap-1.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-700">✓</span>
                  <span className="text-slate-600">Gönderildi</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full font-bold ${c.status === "APPROVED" || c.resolved ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{c.status === "APPROVED" || c.resolved ? "✓" : "2"}</span>
                  <span className="text-slate-600">{c.status === "PENDING" ? "İncelemede" : c.status === "REJECTED" ? "Yayınlanmadı" : c.status === "REMOVED" ? "Kaldırıldı" : "Yayınlandı"}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full font-bold ${c.replies.some((r) => r.isCompany) ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}>{c.replies.some((r) => r.isCompany) ? "✓" : "3"}</span>
                  <span className="text-slate-600">{c.replies.some((r) => r.isCompany) ? "Firma yanıtladı" : "Firma yanıtı bekleniyor"}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full font-bold ${c.resolved ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}>{c.resolved ? "✓" : "4"}</span>
                  <span className="text-slate-600">{c.resolved ? "Çözüldü" : "Çözüm bekleniyor"}</span>
                </li>
              </ol>
            </div>
            {verified && c.status === "APPROVED" && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {!featuredNow && (canFeature ? (
                  <form action={featureComplaint}><input type="hidden" name="id" value={c.id} /><button className="rounded-full bg-amber-100 px-3 py-1.5 font-bold text-amber-900 hover:bg-amber-200" data-testid="feature-btn">⭐ Öne çıkar (3 gün)</button></form>
                ) : <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-500">⭐ Bu ay hakkın doldu</span>)}
                {unanswered && (firmSet.has(c.companyId) ? (
                  remindersLeft(remindersUsed) > 0
                    ? <form action={remindFirm}><input type="hidden" name="id" value={c.id} /><button className="rounded-full bg-sky-100 px-3 py-1.5 font-bold text-sky-800 hover:bg-sky-200" data-testid="remind-btn">🔔 Firmaya “cevap bekleniyor” hatırlat</button></form>
                    : <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-500">🔔 Bu ay hatırlatma hakkın doldu</span>
                ) : <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-500">🔔 Firmanın henüz onaylı hesabı yok</span>)}
              </div>
            )}
          </div>
          );
        })}
        {!complaints.length && <p className="p-6 text-sm text-slate-500">Henüz şikayetin yok.</p>}
      </div>

      {claims.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-lg font-bold">Firma sahiplenme başvurularım</h2>
          <div className="card divide-y divide-slate-100 text-sm">
            {claims.map((c) => (
              <div key={c.id} className="flex justify-between p-4">
                <span>{c.company.name}</span>
                <span className="font-semibold">{{ PENDING: "İnceleniyor", APPROVED: "Onaylandı", REJECTED: "Reddedildi" }[c.status]}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
