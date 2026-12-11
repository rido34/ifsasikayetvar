import BlueTick from "@/components/BlueTick";
import { isVerified, BLUETICK_DAYS } from "@/lib/verified";
import { SHOPIER_KEY, getPriceTl, getSetting, sweepExpiring } from "@/lib/verified-server";
import { approveFirmPremium, grantFirmPremiumManual, rejectFirmPremium, revokeFirmPremium, runMonthlySummaries, savePlanSettings } from "@/app/actions/firmapremium";
import { PERIOD_DAYS, TIERS, YEARLY_MONTHS, activeTier, fmtTl, parsePeriod, parseTier, tierRank, type Tier } from "@/lib/plans";
import { loadPlans } from "@/lib/plans-server";
import { sweepFirmExpiring } from "@/lib/premium-server";
import { PremiumFirmBadge } from "@/components/PremiumFirm";
import { replySupport, savePrice, saveShopierUrl, approveBlueTick, rejectBlueTick, grantBlueTickManual, revokeBlueTick } from "@/app/actions/mavitik";
import { KIND_ICON, KIND_LABEL, STATUS_LABEL_SCAM, displayScam } from "@/lib/scam";
import { decideObjection, decideScam, setScamStatus } from "@/app/actions/dikkat";
import { formatTrMobile } from "@/lib/phone";
import Link from "next/link";
import { redirect } from "next/navigation";
import samplePack from "../../../data/sample-complaints-300.json";
import Attachments from "@/components/Attachments";
import { db } from "@/lib/db";
import { normalizeTr } from "@/lib/search";
import { checkClaimDomain } from "@/lib/domain";
import { requireAdmin } from "@/lib/session";
import { excerpt, formatDate, STATUS_LABEL } from "@/lib/util";
import { AUDIENCES, ANNOUNCE_BODY_MAX, ANNOUNCE_TITLE_MAX } from "@/lib/text";
import { countAudience } from "@/lib/announce";
import { mailEnabled } from "@/lib/mail";
import { collectReport, REPORT_LAST_KEY, REPORT_TO, type ReportEnv } from "@/lib/daily-report";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sendAnnouncementAction, approveClaim, approveComment, approveComplaint, closeCommentReport, closeContact, closeReport, decideRemoval, promoteExistingComplaints, removeComplaintPromotion, removeAllComplaintPromotions, importAndApproveSampleComplaints, rejectClaim, rejectComment, rejectComplaint, removeComplaint } from "@/app/actions/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetim Paneli" };

export default async function Admin({ searchParams }: { searchParams: Promise<{ sekme?: string; q?: string; hata?: string; gonderildi?: string; mesaj?: string; kaldirildi?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  if (!params.sekme) redirect("/admin/ozet");
  const { sekme, q = "", hata, gonderildi, mesaj, kaldirildi } = params;
  const back = `/admin?sekme=${sekme}`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#111a31] via-[#1b2850] to-indigo-800 p-5 text-white shadow-xl sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[.22em] text-indigo-200">OPERASYON MERKEZİ</p><h1 className="mt-2 text-2xl font-black sm:text-3xl">Yönetim paneli</h1><p className="mt-2 max-w-xl text-sm text-indigo-100/80">Şikâyetleri, üyeleri, firmaları ve yayın süreçlerini tek merkezden yönet.</p></div>
          <Link href="/admin/ozet" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-extrabold text-indigo-950 shadow-sm hover:bg-indigo-50">📊 Kontrol kokpitini aç <span aria-hidden>→</span></Link>
        </div>
      </div>
      <div className="mt-6">
        {sekme === "bekleyen" && <Pending back={back} />}
        {sekme === "bildirimler" && <Reports back={back} />}
        {sekme === "kaldirma" && <Removals back={back} />}
        {sekme === "sahiplenme" && <Claims back={back} />}
        {sekme === "iletisim" && <Contacts back={back} />}
        {sekme === "tumu" && <All q={q} />}
        {sekme === "kayitlar" && <Logs />}
        {sekme === "firmaeposta" && <CompanyMails />}
        {sekme === "duyuru" && <Announcements error={hata} sent={gonderildi} />}
        {sekme === "destek" && <SupportTickets back={back} />}
        {sekme === "dikkat" && <ScamAdmin back={back} />}
        {sekme === "firmapremium" && <FirmPremiumAdmin back={back} error={hata} message={mesaj} />}
        {sekme === "mavitik" && <BlueTicks back={back} error={hata} message={mesaj} />}
        {sekme === "rapor" && <DailyReportAdmin error={hata} message={mesaj} />}
        {sekme === "tanitim" && <PromotionAdmin error={hata} message={mesaj} removed={kaldirildi} />}
        {sekme === "ornekler" && <SampleContentAdmin error={hata} message={mesaj} />}
      </div>
    </div>
  );
}

async function DailyReportAdmin({ error, message }: { error?: string; message?: string }) {
  const env = getCloudflareContext().env as unknown as ReportEnv;
  const [d, lastRow] = await Promise.all([collectReport(env), env.DB.prepare('SELECT "value" AS v FROM "Setting" WHERE "key" = ?1').bind(REPORT_LAST_KEY).first<{ v: string }>()]);
  let last: { ok: boolean; at: string; error?: string; trigger?: string } | null = null;
  try { last = lastRow ? JSON.parse(lastRow.v) : null; } catch { last = null; }
  const c = d.counts;
  const v = (x: { pageViews: number; visitors: number } | null) => (x ? `${x.visitors} ziyaretçi / ${x.pageViews} görüntüleme` : "kayıt yok");
  return (
    <div className="space-y-6" data-testid="rapor-admin">
      {message && <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">{message}</div>}
      {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
      <div className="card space-y-3 p-5">
        <h2 className="font-bold">Günlük e-posta raporu</h2>
        <p className="text-sm text-slate-600">Her gün 09:00’da (İstanbul) <b>{REPORT_TO}</b> adresine otomatik gönderilir. Aşağıdaki düğme raporu hemen gönderir.</p>
        <p className="text-xs text-slate-500">Son gönderim: {last ? <b className={last.ok ? "text-brand-700" : "text-rose-700"}>{formatDate(new Date(last.at))} · {last.ok ? "başarılı" : `hata: ${last.error ?? ""}`} ({last.trigger === "cron" ? "otomatik" : "elle"})</b> : "henüz yok"}</p>
        <form action="/api/admin-rapor" method="post"><button className="btn-primary" data-testid="rapor-gonder">📧 Raporu şimdi gönder</button></form>
      </div>
      <div className="card space-y-1 p-5 text-sm">
        <h2 className="mb-2 font-bold">Şu anki sayılar</h2>
        <p>Dün: {v(d.visitorsYesterday)} · Bugün: {v(d.visitorsToday)}</p>
        <p>Üye: +{c.uye24} (24 sa) / {c.uyeT} toplam · Şikayet: +{c.sikayet24} / {c.sikayetT} toplam · Bana da oldu: +{c.banadaoldu24} / {c.banadaolduT}</p>
        <p className="text-xs text-slate-500">Ziyaretçi sayımı {d.trackingSince ?? "—"} tarihinde başladı (çerezsiz, ham IP saklanmaz; bot, yönetim ve dosya istekleri sayılmaz).</p>
      </div>
    </div>
  );
}

async function PromotionAdmin({ error, message, removed }: { error?: string; message?: string; removed?: string }) {
  const now = new Date();
  const [active, activeCount, total] = await Promise.all([
    db.complaint.findMany({ where: { status: "APPROVED", promotionUntil: { gt: now } }, orderBy: { promotionUntil: "desc" }, take: 100, include: { company: true } }),
    db.complaint.count({ where: { status: "APPROVED", promotionUntil: { gt: now } } }),
    db.complaint.count({ where: { status: "APPROVED" } }),
  ]);
  return (
    <div className="space-y-5" data-testid="complaint-promotion-admin">
      <div className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold">🚀 Otomatik şikayet tanıtımı</h2>
        <p className="text-sm leading-6 text-slate-600">Yeni onaylanan her şikayet otomatik olarak 7 gün tanıtım alanına alınır. Tanıtım hedefi şikayet başına 10.000–20.000 görüntülenmedir; bu bir erişim hedefidir, garanti edilmiş trafik değildir. Görüntülenme, beğeni ve “Bana da oldu” sayaçları yalnızca gerçek ziyaretçi etkileşimlerinden oluşur.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3"><b className="block text-xl tabular-nums">{total}</b><span className="text-xs text-slate-500">Yayındaki şikayet</span></div>
          <div className="rounded-xl bg-slate-50 p-3"><b className="block text-xl tabular-nums">{activeCount}</b><span className="text-xs text-slate-500">Aktif tanıtım</span></div>
          <div className="rounded-xl bg-slate-50 p-3"><b className="block text-xl">7 gün</b><span className="text-xs text-slate-500">Otomatik tanıtım süresi</span></div>
        </div>
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error === "onay" ? "Toplu tanıtım için onay kutusunu işaretleyin." : error === "kaldirma-onay" ? "Tanıtımları kaldırmak için onay kutusunu işaretleyin." : error}</p>}
        {message && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✅ {message} yayındaki şikayet 7 gün boyunca tanıtım alanına alındı.</p>}
        {removed !== undefined && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✓ {removed} şikâyetin tanıtımı kaldırıldı.</p>}
        <form action={promoteExistingComplaints} className="space-y-3 border-t border-slate-100 pt-4">
          <p className="text-sm font-semibold">Mevcut yayındaki tüm şikayetleri de tanıtıma dahil et.</p>
          <label className="flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" name="confirm" value="yes" required className="mt-1" /> {total} yayındaki şikayetin tamamını 7 gün süreyle tanıtım alanına almayı onaylıyorum.</label>
          <button className="btn-primary">Mevcut şikayetleri tanıtıma al</button>
        </form>
      </div>
      <div className="card divide-y divide-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div><b>Aktif tanıtımlar</b><p className="text-xs text-slate-500">{activeCount} şikâyetin tanıtımı açık.</p></div>
          <form action={removeAllComplaintPromotions} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="back" value="/admin?sekme=tanitim" />
            <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" name="confirm" value="yes" required /> Tüm aktif tanıtımları kaldırmayı onaylıyorum</label>
            <button className="btn-danger" disabled={!activeCount}>Tüm tanıtımları kaldır</button>
          </form>
        </div>
        {!active.length ? <p className="p-4 text-sm text-slate-500">Şu anda aktif tanıtım kaydı yok.</p> : active.map((c) => <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
          <div><Link href={`/sikayet/${c.id}`} className="font-semibold text-indigo-700 hover:underline">{c.title}</Link><p className="text-xs text-slate-500">{c.company.name} · Gerçek görüntülenme: {c.views} · Gerçek “Bana da oldu”: {c.meTooCount}</p></div>
          <div className="flex items-center gap-3"><span className="text-xs text-emerald-700">Bitiş: {formatDate(c.promotionUntil!)}</span>
            <form action={removeComplaintPromotion}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value="/admin?sekme=tanitim" /><button className="btn-danger">Tanıtımdan kaldır</button></form>
          </div>
        </div>)}
      </div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card p-10 text-center text-slate-500">{children}</div>;
}

async function PendingComments({ back }: { back: string }) {
  const items = await db.comment.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user: true, complaint: { include: { company: true } } } });
  if (!items.length) return null;
  return (
    <div className="mt-8 space-y-4" data-testid="pending-comments">
      <h2 className="text-lg font-bold">Onay bekleyen yorumlar ({items.length})</h2>
      {items.map((m) => (
        <div key={m.id} className="card p-5" data-testid="pending-comment">
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            <span>{formatDate(m.createdAt)} · {m.user.name} ({m.user.email}) · IP: <code>{m.ip}</code></span>
          </div>
          <div className="mt-1 text-sm">Şikayet: <Link href={`/sikayet/${m.complaintId}`} className="font-semibold text-brand-700">{m.complaint.title}</Link> ({m.complaint.company.name})</div>
          <p className="mt-2 whitespace-pre-line break-words text-sm text-slate-700">{excerpt(m.body, 1500)}</p>
          <div className="mt-4 flex gap-2">
            <form action={approveComment}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="back" value={back} /><button className="btn-primary">✓ Yorumu onayla</button></form>
            <form action={rejectComment}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="back" value={back} /><button className="btn-danger">✕ Reddet</button></form>
          </div>
        </div>
      ))}
    </div>
  );
}

async function Contacts({ back }: { back: string }) {
  const items = await db.contactMessage.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100 });
  if (!items.length) return <Empty>İletişim mesajı yok.</Empty>;
  return (
    <div className="space-y-4">
      {items.map((m) => (
        <div key={m.id} className="card p-5" data-testid="contact-item">
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
            <span>{formatDate(m.createdAt)} · {m.name} &lt;{m.email}&gt; · IP: <code>{m.ip}</code></span>
            <b>{m.status === "NEW" ? "YENİ" : "KAPANDI"}</b>
          </div>
          <div className="mt-1 font-semibold">{m.subject}</div>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-600">{m.message}</p>
          <div className="mt-3 flex gap-2">
            <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + m.subject)}`} className="btn-outline">E-posta ile yanıtla</a>
            {m.status === "NEW" && <form action={closeContact}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="back" value={back} /><button className="btn-outline">Kapat</button></form>}
          </div>
        </div>
      ))}
    </div>
  );
}

const MAIL_STATUS: Record<string, string> = {
  SENT: "Gönderildi", FAILED: "Gönderilemedi", SENDING: "Gönderiliyor/yarım kaldı", SKIPPED_OPTOUT: "Atlandı: adres çıkış yapmış", SKIPPED_CAP: "Atlandı: günlük üst sınır", SKIPPED_OFF: "Atlandı: e-posta gönderimi kapalı",
};

async function CompanyMails() {
  const items = await db.companyMailLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { company: { select: { name: true } } } });
  const optouts = await db.companyEmailOptOut.count();
  return (
    <div>
      <p className="mb-3 text-sm text-slate-500">Firmalara giden "hakkınızda şikayet var" e-postaları. Şikayet başına en fazla bir kayıt; firma başına günde en çok 3 e-posta. Çıkış yapan adres sayısı: <b>{optouts}</b>.</p>
      {!items.length ? <Empty>Kayıt yok.</Empty> : (
        <div className="card divide-y divide-slate-100 text-sm">
          {items.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3" data-testid="company-mail-log">
              <span className="text-slate-400">{formatDate(l.createdAt)}</span>
              <b>{l.company.name}</b>
              <span>{l.toEmail}</span>
              <Link href={`/sikayet/${l.complaintId}`} className="text-brand-700">şikayet</Link>
              <span className="ml-auto font-semibold">{MAIL_STATUS[l.status] || l.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

async function Pending({ back }: { back: string }) {
  const all = await db.complaint.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { company: true, category: true, user: true, attachments: { orderBy: { createdAt: "asc" } } } });
  // Mavi tikli (doğrulanmış) üyelerin şikayetleri sırada öne alınır; kendi içinde eskiden yeniye (sort kararlıdır).
  const items = [...all].sort((a, b) => Number(!b.guestSubmission && isVerified(b.user.verifiedUntil)) - Number(!a.guestSubmission && isVerified(a.user.verifiedUntil)));
  const comments = <PendingComments back={back} />;
  if (!items.length) return <><Empty>Onay bekleyen şikayet yok 🎉</Empty>{comments}</>;
  return (
    <>
    <div className="space-y-4">
      {items.map((c) => (
        <div key={c.id} className="card p-5" data-testid="pending-item">
          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            <b className="text-slate-800">{c.guestCompanyName || c.company.name}</b> · {c.category.name} · {c.guestSubmission ? <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900">ÜYELİKSİZ GÖNDERİM · {c.guestName || "İsim belirtilmedi"}{c.guestEmail ? " · " + c.guestEmail : " · E-posta yok"}</span> : <>{isVerified(c.user.verifiedUntil) && <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-1.5 font-bold text-sky-700 ring-1 ring-sky-200" data-testid="pending-verified"><BlueTick className="h-3.5 w-3.5" title="" />Doğrulanmış üye</span>} {c.user.name} ({c.user.email}{c.user.phone ? " · ☎ " + formatTrMobile(c.user.phone) : ""})</>} · {formatDate(c.createdAt)} · 🙋 {c.meTooCount} · IP: <code>{c.ip}</code>
            {c.piiMasked && <span className="rounded bg-amber-100 px-1.5 text-amber-800">kişisel veri maskelendi</span>}
            {c.attachments.some((a) => a.kind === "PHOTO") && <span className="rounded bg-slate-100 px-1.5">📷 {c.attachments.filter((a) => a.kind === "PHOTO").length} fotoğraf</span>}
            {c.attachments.some((a) => a.kind === "VIDEO") && <span className="rounded bg-slate-100 px-1.5">🎬 video var</span>}
          </div>
          <h3 className="mt-2 font-bold">{c.title}</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{excerpt(c.body, 600)}</p>
          <Attachments items={c.attachments} adminBack={back} compact />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <form action={approveComplaint}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-primary">✓ Onayla ve yayınla</button></form>
            <Link href={`/admin/sikayet/${c.id}`} className="btn-outline">✎ Düzenle</Link>
            <form action={rejectComplaint} className="flex flex-1 gap-2">
              <input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} />
              <input name="reason" placeholder="Ret sebebi (şikayetçiye gösterilir)" className="input min-w-40 flex-1" />
              <button className="btn-danger">Reddet</button>
            </form>
          </div>
        </div>
      ))}
    </div>
    {comments}
    </>
  );
}

async function Reports({ back }: { back: string }) {
  const items = await db.report.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, include: { complaint: { include: { company: true } }, reporter: true } });
  const cItems = await db.commentReport.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, include: { comment: { include: { complaint: { select: { id: true, title: true } }, user: { select: { email: true } } } }, reporter: true } });
  if (!items.length && !cItems.length) return <Empty>Açık bildirim yok.</Empty>;
  return (
    <div className="space-y-4">
      {cItems.map((r) => (
        <div key={r.id} className="card p-5" data-testid="comment-report">
          <div className="text-xs text-slate-500">{formatDate(r.createdAt)} · {r.reporter ? r.reporter.email : "Ziyaretçi"} · IP: <code>{r.ip}</code></div>
          <div className="mt-1 font-semibold text-rose-700">🚩 Yorum bildirimi: {r.reason}</div>
          {r.details && <p className="text-sm text-slate-600">{r.details}</p>}
          <blockquote className="mt-2 border-l-4 border-slate-200 pl-3 text-sm text-slate-700">{excerpt(r.comment.body, 600)} <span className="text-xs text-slate-400">({r.comment.user.email}, {r.comment.status})</span></blockquote>
          <div className="mt-2 text-sm">Şikayet: <Link href={`/sikayet/${r.comment.complaint.id}`} className="font-semibold text-brand-700">{r.comment.complaint.title}</Link></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {r.comment.status === "APPROVED" && <form action={rejectComment}><input type="hidden" name="id" value={r.commentId} /><input type="hidden" name="back" value={back} /><button className="btn-danger">Yorumu yayından kaldır</button></form>}
            <form action={closeCommentReport}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /><button className="btn-outline">Bildirimi kapat</button></form>
          </div>
        </div>
      ))}
      {items.map((r) => (
        <div key={r.id} className="card p-5">
          <div className="text-xs text-slate-500">{formatDate(r.createdAt)} · {r.reporter ? r.reporter.email : "Ziyaretçi"} · IP: <code>{r.ip}</code></div>
          <div className="mt-1 font-semibold text-rose-700">🚩 {r.reason}</div>
          {r.details && <p className="text-sm text-slate-600">{r.details}</p>}
          <div className="mt-2 text-sm">Şikayet: <Link href={`/sikayet/${r.complaintId}`} className="font-semibold text-brand-700">{r.complaint.title}</Link> ({r.complaint.company.name}, {STATUS_LABEL[r.complaint.status]})</div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/admin/sikayet/${r.complaintId}`} className="btn-outline">✎ Şikayeti düzenle</Link>
            {r.complaint.status !== "REMOVED" && (
              <form action={removeComplaint}><input type="hidden" name="id" value={r.complaintId} /><input type="hidden" name="note" value={`Bildirim: ${r.reason}`} /><input type="hidden" name="back" value={back} /><button className="btn-danger">Şikayeti yayından kaldır</button></form>
            )}
            <form action={closeReport}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /><button className="btn-outline">Bildirimi kapat</button></form>
          </div>
        </div>
      ))}
    </div>
  );
}

async function Removals({ back }: { back: string }) {
  const items = await db.removalRequest.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], include: { complaint: true }, take: 50 });
  if (!items.length) return <Empty>İçerik kaldırma talebi yok.</Empty>;
  return (
    <div className="space-y-4">
      {items.map((r) => (
        <div key={r.id} className="card p-5">
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
            <span>{formatDate(r.createdAt)} · {r.name} &lt;{r.email}&gt; {r.phone && `· ${r.phone}`} · IP: <code>{r.ip}</code></span>
            <b>{{ PENDING: "BEKLİYOR", ACCEPTED: "KABUL EDİLDİ", REJECTED: "REDDEDİLDİ" }[r.status]}</b>
          </div>
          <div className="mt-1 font-semibold">{r.reason}</div>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{r.details}</p>
          <div className="mt-2 text-sm">Link: <span className="break-all">{r.complaintUrl}</span> {r.complaint ? <Link href={`/sikayet/${r.complaint.id}`} className="text-brand-700">({r.complaint.title})</Link> : <span className="text-rose-600">(eşleşen şikayet bulunamadı)</span>}</div>
          {r.adminNote && <div className="mt-1 text-xs text-slate-500">Not: {r.adminNote}</div>}
          {r.status === "PENDING" && (
            <form action={decideRemoval} className="mt-4 flex flex-wrap gap-2">
              <input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} />
              <input name="note" placeholder="Talep sahibine not (isteğe bağlı)" className="input min-w-40 flex-1" />
              <button name="decision" value="accept" className="btn-danger">Kabul et ve içeriği kaldır</button>
              <button name="decision" value="reject" className="btn-outline">Reddet</button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}

function DomainBadge({ email, website }: { email: string; website: string | null }) {
  const d = checkClaimDomain(email, website);
  const m = {
    match: ["bg-brand-50 text-brand-700", `✓ E-posta alan adı (${d.emailDomain}) firma web sitesiyle eşleşiyor`],
    mismatch: ["bg-amber-50 text-amber-800", `⚠ E-posta alan adı (${d.emailDomain}) firma sitesiyle (${d.siteDomain}) eşleşmiyor`],
    free: ["bg-amber-50 text-amber-800", `⚠ Ücretsiz e-posta sağlayıcısı (${d.emailDomain}); kurumsal adres değil`],
    "no-site": ["bg-slate-100 text-slate-600", `Firma web sitesi kayıtlı değil; ${d.emailDomain} alan adı karşılaştırılamadı`],
    "no-email": ["bg-slate-100 text-slate-600", "E-posta okunamadı"],
  }[d.status];
  return <div className={`mt-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${m[0]}`} data-testid="claim-domain" data-status={d.status}>{m[1]}</div>;
}

async function Claims({ back }: { back: string }) {
  const items = await db.claimRequest.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { company: true, user: true, documents: { orderBy: { createdAt: "asc" } } } });
  if (!items.length) return <Empty>Bekleyen firma başvurusu yok.</Empty>;
  return (
    <div className="space-y-4">
      {items.map((c) => (
        <div key={c.id} className="card p-5" data-testid="claim-item">
          <div className="font-bold">{c.company.name}</div>
          <div className="mt-1 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
            <span>Yetkili: {c.contactName} ({c.position})</span><span>Hesap: {c.user.email}{c.user.phone ? ` · ☎ ${formatTrMobile(c.user.phone)}` : ""}</span>
            <span>Telefon: {c.phone}</span><span>Kurumsal e-posta: {c.workEmail}</span>
          </div>
          <DomainBadge email={c.workEmail} website={c.company.website} />
          <div className="mt-2 text-sm" data-testid="claim-docs-admin">
            <span className="text-slate-600">Belgeler: </span>
            {c.documents.length ? c.documents.map((d) => (
              <a key={d.id} href={`/api/admin-belge/${d.id}`} target="_blank" rel="noopener" className="mr-3 inline-block font-semibold text-brand-700 hover:underline">📎 {d.originalName}</a>
            )) : <span className="text-amber-700">yüklenmemiş</span>}
          </div>
          {c.note && <p className="mt-2 text-sm text-slate-500">Not: {c.note}</p>}
          <p className="mt-2 text-xs text-amber-700">Onaylamadan önce kurumsal e-posta / telefon ile doğrulama yapın.</p>
          <div className="mt-4 flex gap-2">
            <form action={approveClaim}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-primary">✓ Onayla (işletme hesabı yap)</button></form>
            <form action={rejectClaim}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="back" value={back} /><button className="btn-outline">Reddet</button></form>
          </div>
        </div>
      ))}
    </div>
  );
}

async function All({ q }: { q: string }) {
  const items = await db.complaint.findMany({
    where: q ? { OR: [{ searchText: { contains: normalizeTr(q) } }, { company: { nameNorm: { contains: normalizeTr(q) } } }] } : undefined,
    orderBy: { createdAt: "desc" }, take: 100, include: { company: true },
  });
  return (
    <>
      <form className="mb-4 flex max-w-md gap-2"><input type="hidden" name="sekme" value="tumu" /><input name="q" defaultValue={q} placeholder="Başlık veya firma…" className="input" /><button className="btn-primary">Ara</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Başlık</th><th className="p-3">Firma</th><th className="p-3">Durum</th><th className="p-3">Bana da oldu</th><th className="p-3">Tarih</th><th className="p-3">IP</th><th></th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-medium">{c.title}</td><td className="p-3">{c.company.name}</td>
                <td className="p-3">{STATUS_LABEL[c.status]}{c.resolved && " · Çözüldü"}</td>
                <td className="p-3 tabular-nums">🙋 {c.meTooCount}</td>
                <td className="whitespace-nowrap p-3 text-xs">{formatDate(c.createdAt)}</td><td className="p-3 text-xs"><code>{c.ip}</code></td>
                <td className="p-3"><Link href={`/admin/sikayet/${c.id}`} className="text-brand-700">Düzenle</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

async function Logs() {
  const items = await db.moderationLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { admin: true } });
  if (!items.length) return <Empty>Henüz işlem kaydı yok.</Empty>;
  return (
    <div className="card divide-y divide-slate-100 text-sm">
      {items.map((l) => (
        <div key={l.id} className="flex flex-wrap gap-3 p-3">
          <span className="text-xs text-slate-400">{formatDate(l.createdAt)}</span><b>{l.action}</b><span>{l.targetType} {l.targetId.slice(-8)}</span>
          <span className="text-slate-500">{l.admin.email}</span>{l.note && <span className="text-slate-500">· {l.note}</span>}
        </div>
      ))}
    </div>
  );
}

const ANN_MAIL: Record<string, string> = { SKIPPED_OFF: "E-posta: kapalı (yalnızca site içi)", SENT: "E-posta: gönderildi", PARTIAL: "E-posta: kısmen (üst sınır)" };

async function Announcements({ error, sent }: { error?: string; sent?: string }) {
  const [items, all, members, companies] = await Promise.all([
    db.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    countAudience("ALL"), countAudience("MEMBERS"), countAudience("COMPANIES"),
  ]);
  const n: Record<string, number> = { ALL: all, MEMBERS: members, COMPANIES: companies };
  return (
    <div className="grid gap-6 lg:grid-cols-2" data-testid="announce-tab">
      <form action={sendAnnouncementAction} className="card space-y-4 p-5" data-testid="announce-form">
        <h2 className="text-lg font-bold">📣 Üyelere toplu mesaj</h2>
        <p className="text-sm text-slate-500">Mesaj, seçilen üyelerin hesabına <b>“Duyuru”</b> bildirimi olarak düşer (Profil → Bildirimler). {mailEnabled() ? "E-posta açık: duyuru e-postasını kapatmamış, doğrulanmış üyelere de e-posta gider." : "E-posta gönderimi şu an kapalı: yalnızca site içi bildirim gider."}</p>
        {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700" data-testid="announce-error">{error}</div>}
        {sent && <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800" data-testid="announce-ok">✅ Duyuru {sent} üyeye gönderildi.</div>}
        <div><label className="label" htmlFor="ann-title">Başlık</label><input id="ann-title" name="title" required minLength={3} maxLength={ANNOUNCE_TITLE_MAX} className="input" placeholder="Ör. Yeni özellik: anonim paylaşım" /></div>
        <div><label className="label" htmlFor="ann-body">Mesaj <span className="font-normal text-slate-400">(düz metin, en çok {ANNOUNCE_BODY_MAX} karakter; HTML temizlenir)</span></label><textarea id="ann-body" name="body" required minLength={5} maxLength={ANNOUNCE_BODY_MAX} rows={6} className="input" /></div>
        <fieldset>
          <legend className="label">Alıcılar</legend>
          <div className="grid gap-2 text-sm">
            {Object.entries(AUDIENCES).map(([k, label], i) => (
              <label key={k} className="flex items-center gap-2"><input type="radio" name="audience" value={k} defaultChecked={i === 0} /> {label} <span className="text-slate-400">({n[k]})</span></label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="onay" required className="mt-1" /> Mesajın seçilen tüm üyelere gideceğini ve geri alınamayacağını onaylıyorum.</label>
        <button className="btn-primary w-full">Duyuruyu gönder</button>
      </form>
      <div>
        <h2 className="mb-3 text-lg font-bold">Gönderilen duyurular</h2>
        {!items.length ? <Empty>Henüz duyuru gönderilmedi.</Empty> : (
          <div className="card divide-y divide-slate-100 text-sm">
            {items.map((a) => (
              <div key={a.id} className="p-4" data-testid="announce-item">
                <div className="flex flex-wrap gap-x-3 text-xs text-slate-500">
                  <span>{formatDate(a.createdAt)}</span><span>{AUDIENCES[a.audience as keyof typeof AUDIENCES] || a.audience}</span><b>{a.recipients} alıcı</b><span>{ANN_MAIL[a.emailStatus] || a.emailStatus}{a.emailed ? ` (${a.emailed})` : ""}</span>
                </div>
                <div className="mt-1 font-semibold">{a.title}</div>
                <p className="mt-1 whitespace-pre-line break-words text-slate-600">{excerpt(a.body, 400)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

async function BlueTicks({ back, error, message }: { back: string; error?: string; message?: string }) {
  await sweepExpiring(); // süresi ≤3 gün kalanlara (bildirilmemişse) hatırlatma
  const now = new Date();
  const [price, shopier, pending, active, history] = await Promise.all([
    getPriceTl(),
    getSetting(SHOPIER_KEY),
    db.blueTickRequest.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true, email: true, verifiedUntil: true } } } }),
    db.user.findMany({ where: { verifiedUntil: { gt: now } }, orderBy: { verifiedUntil: "asc" }, select: { id: true, name: true, email: true, verifiedUntil: true }, take: 200 }),
    db.blueTickRequest.findMany({ where: { status: { not: "PENDING" } }, orderBy: { decidedAt: "desc" }, take: 15, include: { user: { select: { name: true, email: true } } } }),
  ]);
  const bk = <input type="hidden" name="back" value={back} />;
  return (
    <div className="space-y-6" data-testid="bluetick-admin">
      {message && <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800" data-testid="bluetick-admin-msg">{message}</div>}
      {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" data-testid="bluetick-admin-err">{error}</div>}

      <form action={saveShopierUrl} className="card space-y-2 p-5" data-testid="shopier-form">
        <h2 className="font-bold">Shopier ödeme bağlantısı</h2>
        <p className="text-sm text-slate-600">Shopier’deki “Doğrulanmış üye (99 TL)” ürününün bağlantısını buraya yapıştırın (https://www.shopier.com/… ). Boş bırakılırsa üyelere “Yakında” görünür.</p>
        {bk}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input name="url" type="url" defaultValue={shopier ?? ""} placeholder="https://www.shopier.com/..." className="input flex-1" data-testid="shopier-input" />
          <button className="btn-primary">Kaydet</button>
        </div>
        <p className="text-xs text-slate-500">Durum: {shopier ? <b className="text-brand-700">Aktif: satın al düğmesi bu bağlantıyı yeni sekmede açar.</b> : <b className="text-amber-700">Ayarlı değil: düğme “Yakında” gösteriyor.</b>}</p>
      </form>

      <form action={savePrice} className="card space-y-2 p-5" data-testid="price-form">
        <h2 className="font-bold">Aylık fiyat</h2>
        <p className="text-sm text-slate-600">/mavi-tik sayfasında gösterilen aylık fiyat (TL). Shopier’deki ürün fiyatını da aynı yapın; ödeme Shopier’de bu tutarla alınır.</p>
        {bk}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input name="price" type="number" min={1} max={100000} step={1} required defaultValue={price} className="input sm:w-40" data-testid="price-input" aria-label="Aylık fiyat (TL)" />
          <button className="btn-primary">Fiyatı kaydet</button>
        </div>
      </form>

      <div>
        <h2 className="mb-3 text-lg font-bold">Bekleyen başvurular ({pending.length})</h2>
        {!pending.length && <Empty>Bekleyen mavi tik başvurusu yok</Empty>}
        <div className="space-y-4">
          {pending.map((r) => (
            <div key={r.id} className="card p-5" data-testid="bluetick-item">
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                <b>{r.user.name}</b><span className="text-slate-500">{r.user.email}</span><span className="text-slate-500">{formatDate(r.createdAt)}</span>
              </div>
              <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                <div><dt className="inline text-slate-500">Sipariş no: </dt><dd className="inline font-mono font-bold">{r.orderNo}</dd></div>
                <div><dt className="inline text-slate-500">Ödemedeki ad: </dt><dd className="inline font-semibold">{r.payerName}</dd></div>
                {r.note && <div className="sm:col-span-2"><dt className="inline text-slate-500">Not: </dt><dd className="inline">{r.note}</dd></div>}
                <div className="sm:col-span-2 text-xs text-slate-500">{isVerified(r.user.verifiedUntil) ? `Şu an aktif (bitiş ${formatDate(r.user.verifiedUntil!)}): onayda süre uzatılır.` : "Şu an aktif değil: onayda bugünden itibaren başlar."} Onay = +{BLUETICK_DAYS} gün.</div>
              </dl>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <form action={approveBlueTick}><input type="hidden" name="id" value={r.id} />{bk}<button className="btn-primary" data-testid="bluetick-approve">✓ Onayla (+{BLUETICK_DAYS} gün)</button></form>
                <form action={rejectBlueTick} className="flex flex-1 gap-2"><input type="hidden" name="id" value={r.id} />{bk}<input name="reason" placeholder="Ret sebebi (üyeye gösterilir)" className="input min-w-40 flex-1" /><button className="btn-danger" data-testid="bluetick-reject">Reddet</button></form>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form action={grantBlueTickManual} className="card space-y-2 p-5" data-testid="bluetick-grant">
        <h2 className="font-bold">Manuel ver / uzat</h2>
        {bk}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input name="email" type="email" required placeholder="Üyenin e-postası" className="input flex-1" />
          <input name="days" type="number" min={1} max={365} defaultValue={BLUETICK_DAYS} className="input sm:w-28" aria-label="Gün" />
          <button className="btn-primary">Ver</button>
        </div>
      </form>

      <div>
        <h2 className="mb-3 text-lg font-bold">Aktif doğrulanmış üyeler ({active.length})</h2>
        {!active.length && <Empty>Aktif mavi tikli üye yok</Empty>}
        <div className="card divide-y divide-slate-100">
          {active.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-2 p-3 text-sm" data-testid="bluetick-active-row">
              <BlueTick className="h-4 w-4" /><b>{u.name}</b><span className="text-slate-500">{u.email}</span>
              <span className="ml-auto text-xs text-slate-500">bitiş {formatDate(u.verifiedUntil!)}</span>
              <form action={revokeBlueTick}><input type="hidden" name="userId" value={u.id} />{bk}<button className="btn-outline !px-3 !py-1 text-xs">Kaldır</button></form>
            </div>
          ))}
        </div>
      </div>

      {history.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-bold">Son kararlar</h2>
          <div className="card divide-y divide-slate-100 text-sm">
            {history.map((r) => (
              <div key={r.id} className="flex flex-wrap gap-x-3 p-3"><span className={r.status === "APPROVED" ? "font-bold text-brand-700" : "font-bold text-rose-700"}>{r.status === "APPROVED" ? "Onaylandı" : "Reddedildi"}</span><span>{r.user.name}</span><span className="font-mono text-slate-500">{r.orderNo}</span>{r.rejectReason && <span className="text-slate-500">({r.rejectReason})</span>}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

async function SupportTickets({ back }: { back: string }) {
  const now = new Date();
  const open = await db.supportTicket.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, name: true, email: true, verifiedUntil: true, company: { select: { name: true, premiumUntil: true, planTier: true } } } } } });
  // En yeni dört destek konuşması önde görünür; eski kayıtlar ayrı bir açılır alanda tutulur.
  const recent = open.slice(0, 4);
  const older = open.slice(4);
  const done = await db.supportTicket.findMany({ where: { status: "DONE" }, orderBy: { repliedAt: "desc" }, take: 4, include: { user: { select: { name: true } } } });
  const renderTicket = (t: (typeof open)[number]) => (
    <div id={`support-detail-${t.id}`} key={t.id} className="card scroll-mt-24 p-5" data-testid="support-item">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {isVerified(t.user.verifiedUntil, now.getTime()) && <span className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 text-xs font-bold text-sky-700 ring-1 ring-sky-200" data-testid="support-verified"><BlueTick className="h-3.5 w-3.5" title="" />Doğrulanmış üye</span>}
        <b>{t.user.name}</b><span className="text-slate-500">{t.user.email}</span><span className="text-slate-500">{formatDate(t.createdAt)}</span>
        {t.companyId && t.user.company && <span data-testid="support-firm-tag"><PremiumFirmBadge small tier={activeTier(t.user.company) ?? "PROFESYONEL"} /> <b>{t.user.company.name}</b></span>}
      </div>
      <h3 className="mt-2 font-bold">{t.subject}</h3>
      <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">{t.message}</p>
      {t.reply && <div className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm"><b className="text-indigo-900">Önceki yanıt</b><p className="mt-1 whitespace-pre-line text-indigo-950">{t.reply}</p></div>}
      <form action={replySupport} className="mt-3 space-y-2">
        <input type="hidden" name="id" value={t.id} /><input type="hidden" name="back" value={back} />
        <textarea name="reply" rows={3} maxLength={3000} placeholder="Cevabınız (üyeye sitede bildirim olarak gider). Boş bırakıp kapatabilirsiniz." className="input" data-testid="support-reply" />
        <button className="btn-primary" data-testid="support-send">Cevapla ve kapat</button>
      </form>
    </div>
  );
  return (
    <div className="space-y-6" data-testid="support-admin">
      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="text-lg font-bold">Son 4 destek konuşması</h2><p className="text-xs text-slate-500">Bir konuşmaya dokununca mesajının bulunduğu bölüme inersin.</p></div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">{open.length} bekleyen</span>
        </div>
        {!recent.length && <p className="text-sm text-slate-500">Bekleyen destek mesajı yok.</p>}
        <div className="divide-y divide-slate-100">
          {recent.map((t) => (
            <a key={t.id} href={`#support-detail-${t.id}`} className="flex min-w-0 items-center gap-3 py-3 hover:text-indigo-700">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-black text-indigo-700">{(t.user.name || "?").slice(0,1).toLocaleUpperCase("tr-TR")}</span>
              <span className="min-w-0 flex-1"><b className="block truncate text-sm">{t.subject}</b><span className="block truncate text-xs text-slate-500">{t.user.name} · {excerpt(t.message, 90)}</span></span>
              <span className="shrink-0 text-[11px] text-slate-400">{formatDate(t.createdAt)}</span><span aria-hidden className="text-slate-400">↓</span>
            </a>
          ))}
        </div>
      </section>
      <div className="space-y-4">
        {recent.map(renderTicket)}
      </div>
      {older.length > 0 && (
        <details className="card group p-4">
          <summary className="cursor-pointer list-none font-bold">Diğer bekleyen konuşmalar ({older.length}) <span className="float-right text-slate-400 group-open:rotate-180">⌄</span></summary>
          <div className="mt-4 space-y-4">{older.map(renderTicket)}</div>
        </details>
      )}
      {done.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-bold">Son cevaplanan 4 konuşma</h2>
          <div className="card divide-y divide-slate-100 text-sm">
            {done.map((t) => <div key={t.id} className="flex flex-wrap gap-x-3 p-3"><b>{t.user.name}</b><span>{t.subject}</span>{!t.reply && <span className="text-slate-400">(cevapsız kapatıldı)</span>}</div>)}
          </div>
        </div>
      )}
    </div>
  );
}

async function ScamAdmin({ back }: { back: string }) {
  const [pendingEntries, objections, published] = await Promise.all([
    db.scamEntry.findMany({ where: { reports: { some: { status: "PENDING" } } }, orderBy: { updatedAt: "asc" }, include: { reports: { where: { status: "PENDING" }, include: { user: { select: { name: true, email: true } } } } } }),
    db.scamObjection.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "asc" }, include: { entry: true } }),
    db.scamEntry.findMany({ where: { status: { in: ["REVIEW", "APPROVED", "HIDDEN"] } }, orderBy: { updatedAt: "desc" }, take: 100 }),
  ]);
  const bk = <input type="hidden" name="back" value={back} />;
  const ent = (kind: string, value: string) => <span className="break-all font-mono font-bold">{KIND_ICON[kind as keyof typeof KIND_ICON]} {displayScam(kind, value)}</span>;
  return (
    <div className="space-y-8" data-testid="scam-admin">
      <div>
        <h2 className="mb-3 text-lg font-bold">Bekleyen bildirimler ({pendingEntries.length} kayıt)</h2>
        {!pendingEntries.length && <Empty>Bekleyen Dikkat bildirimi yok</Empty>}
        <div className="space-y-4">
          {pendingEntries.map((e) => (
            <div key={e.id} className="card p-5" data-testid="scam-pending">
              <div className="flex flex-wrap items-center gap-2 text-sm">{ent(e.kind, e.value)}<span className="text-xs text-slate-500">{KIND_LABEL[e.kind as keyof typeof KIND_LABEL]} · şu an: {STATUS_LABEL_SCAM[e.status]} · onaylı bildirim: {e.reportCount}</span></div>
              <ul className="mt-2 space-y-2 text-sm">
                {e.reports.map((r) => (
                  <li key={r.id} className="rounded-xl bg-slate-50 p-2.5">
                    <div className="text-xs text-slate-500">{r.user.name} ({r.user.email}) · {formatDate(r.createdAt)}</div>
                    <div className="flex flex-wrap gap-2">{r.complaintIds.split(",").map((cid) => <Link key={cid} href={`/sikayet/${cid}`} target="_blank" className="text-xs font-semibold text-brand-700 underline">şikayet {cid.slice(-6)}</Link>)}</div>
                    {r.note && <div className="mt-1">{r.note}</div>}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                {[["approve", "✓ Onaylı uyarı olarak yayınla", "btn-primary"], ["review", "İnceleniyor olarak yayınla", "btn-outline"], ["reject", "Reddet", "btn-danger"]].map(([d, l, c]) => (
                  <form key={d} action={decideScam}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="decision" value={d} />{bk}<button className={c} data-testid={`scam-${d}`}>{l}</button></form>
                ))}
              </div>
              {e.status === "HIDDEN" && <p className="mt-2 text-xs text-amber-700">Bu kayıt gizli; onaylamak onu yeniden yayınlamaz (aşağıdaki listeden “Göster” kullanın).</p>}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold">İtiraz / kaldırma talepleri ({objections.length})</h2>
        {!objections.length && <Empty>Bekleyen itiraz yok</Empty>}
        <div className="space-y-4">
          {objections.map((o) => (
            <div key={o.id} className="card p-5" data-testid="scam-objection">
              <div className="text-sm">{ent(o.entry.kind, o.entry.value)} <span className="text-xs text-slate-500">· {STATUS_LABEL_SCAM[o.entry.status]}</span></div>
              <div className="mt-1 text-xs text-slate-500">{o.name} ({o.email}) · {formatDate(o.createdAt)} · IP: <code>{o.ip}</code></div>
              <p className="mt-2 whitespace-pre-line break-words text-sm">{o.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[["hide", "Yayından kaldır (gizle)", "btn-danger"], ["review", "İnceleniyor bırak", "btn-outline"], ["approve", "Onaylı uyarı olarak bırak", "btn-primary"]].map(([d, l, c]) => (
                  <form key={d} action={decideObjection}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="decision" value={d} />{bk}<button className={c} data-testid={`objection-${d}`}>{l}</button></form>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold">Yayındaki / gizli kayıtlar ({published.length})</h2>
        <div className="card divide-y divide-slate-100 text-sm">
          {published.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center gap-2 p-3" data-testid="scam-published">
              {ent(e.kind, e.value)}<span className="text-xs text-slate-500">{STATUS_LABEL_SCAM[e.status]} · {e.reportCount} bildirim</span>
              <span className="ml-auto flex gap-1">
                {e.status !== "HIDDEN" ? (
                  <form action={setScamStatus} className="flex gap-1"><input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="HIDDEN" />{bk}<input name="reason" placeholder="Gizleme sebebi" className="input !py-1 text-xs" /><button className="btn-outline !px-3 !py-1 text-xs" data-testid="scam-hide">Gizle</button></form>
                ) : (
                  <form action={setScamStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="REVIEW" />{bk}<button className="btn-outline !px-3 !py-1 text-xs" data-testid="scam-unhide">Göster (İnceleniyor)</button></form>
                )}
                {e.status === "REVIEW" && <form action={setScamStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="APPROVED" />{bk}<button className="btn-outline !px-3 !py-1 text-xs">Onaylı uyarı yap</button></form>}
              </span>
            </div>
          ))}
          {!published.length && <p className="p-4 text-slate-500">Henüz kayıt yok.</p>}
        </div>
      </div>
    </div>
  );
}

async function FirmPremiumAdmin({ back, error, message }: { back: string; error?: string; message?: string }) {
  await sweepFirmExpiring(); // süresi ≤3 gün kalan paketli firmalara (bildirilmemişse) hatırlatma
  const now = new Date();
  const [plans, pending, active, history] = await Promise.all([
    loadPlans(),
    db.firmPremiumRequest.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { company: { select: { id: true, name: true, slug: true, premiumUntil: true, planTier: true, claimed: true } }, user: { select: { name: true, email: true } } } }),
    db.company.findMany({ where: { premiumUntil: { gt: now } }, orderBy: { premiumUntil: "asc" }, select: { id: true, name: true, slug: true, premiumUntil: true, planTier: true }, take: 200 }),
    db.firmPremiumRequest.findMany({ where: { status: { not: "PENDING" } }, orderBy: { decidedAt: "desc" }, take: 15, include: { company: { select: { name: true } } } }),
  ]);
  const nameOf = (t: Tier) => plans.find((p) => p.tier === t)!.name;
  const bk = <input type="hidden" name="back" value={back} />;
  return (
    <div className="space-y-6" data-testid="firmpremium-admin">
      {message && <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800" data-testid="firmpremium-admin-msg">{message}</div>}
      {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" data-testid="firmpremium-admin-err">{error}</div>}
      <p className="text-sm text-slate-600">Ücretli firma paketleri (Standart / Profesyonel / Kurumsal; ücretsiz paket yok). Herkese açık sayfalar: <Link href="/paketler" className="font-semibold text-brand-700">/paketler</Link> · <Link href="/firma-premium" className="font-semibold text-brand-700">/firma-premium</Link>. Üyelerin mavi tiki (99 TL) ayrıdır: “Mavi tik” sekmesi.</p>
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((p) => (
          <form key={p.tier} action={savePlanSettings} className="card space-y-2 p-4 text-sm" data-testid={`plan-form-${p.tier}`}>
            <h2 className="font-bold">{p.name} <span className="text-xs font-normal text-slate-400">({p.tier})</span></h2>
            {bk}<input type="hidden" name="tier" value={p.tier} />
            <label className="block text-xs font-semibold text-slate-600">Paket adı<input name="name" defaultValue={p.name} maxLength={30} className="input mt-1" data-testid={`plan-name-${p.tier}`} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-semibold text-slate-600">Aylık fiyat (TL)<input name="priceM" type="number" min={1} max={100000} defaultValue={p.priceMonthly} className="input mt-1" data-testid={`plan-priceM-${p.tier}`} /></label>
              <label className="block text-xs font-semibold text-slate-600">Yıllık fiyat (TL)<input name="priceY" type="number" min={1} max={100000} defaultValue={p.priceYearly} className="input mt-1" data-testid={`plan-priceY-${p.tier}`} /></label>
            </div>
            <label className="block text-xs font-semibold text-slate-600">Shopier bağlantısı: aylık<input name="urlM" type="url" defaultValue={p.urlMonthly ?? ""} placeholder="https://www.shopier.com/..." className="input mt-1" data-testid={`plan-urlM-${p.tier}`} /></label>
            <label className="block text-xs font-semibold text-slate-600">Shopier bağlantısı: yıllık<input name="urlY" type="url" defaultValue={p.urlYearly ?? ""} placeholder="https://www.shopier.com/..." className="input mt-1" data-testid={`plan-urlY-${p.tier}`} /></label>
            <p className="text-xs text-slate-500">Aylık: {p.urlMonthly ? <b className="text-brand-700">bağlantı var</b> : <b className="text-amber-700">“Yakında”</b>} · Yıllık: {p.urlYearly ? <b className="text-brand-700">bağlantı var</b> : <b className="text-amber-700">“Yakında”</b>}</p>
            <button className="btn-primary w-full" data-testid={`plan-save-${p.tier}`}>Kaydet</button>
          </form>
        ))}
      </div>
      <p className="text-xs text-slate-500">Yıllık fiyat boş bırakılırsa aylık × {YEARLY_MONTHS} (2 ay bedava) olur. Fiyatları Shopier ürünlerinde de aynı yapın. Paket süresi aylıkta {PERIOD_DAYS.MONTHLY}, yıllıkta {PERIOD_DAYS.YEARLY} gündür; otomatik yenileme yoktur.</p>
      <form action={runMonthlySummaries} className="card flex flex-wrap items-center gap-3 p-4 text-sm" data-testid="monthly-summary-form">
        {bk}
        <div className="min-w-0 flex-1"><b>Aylık özet</b><p className="text-xs text-slate-500">Her ayın ilk 5 günü otomatik gider (günlük cron). Buradan elle de gönderebilirsiniz; her firmaya ay başına yalnızca bir kez gider.</p></div>
        <button className="btn-outline" data-testid="monthly-summary-run">Geçen ayın özetini şimdi gönder</button>
      </form>
      <div>
        <h2 className="mb-3 text-lg font-bold">Bekleyen başvurular ({pending.length})</h2>
        {!pending.length && <Empty>Bekleyen firma paketi başvurusu yok</Empty>}
        <div className="space-y-4">
          {pending.map((r) => {
            const tier = parseTier(r.planTier) ?? "PROFESYONEL";
            const period = parsePeriod(r.period) ?? "MONTHLY";
            const plan = plans.find((p) => p.tier === tier)!;
            const days = PERIOD_DAYS[period];
            return (
              <div key={r.id} className="card p-5" data-testid="firmpremium-item">
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                  <Link href={`/firma/${r.company.slug}`} className="font-bold text-brand-700">{r.company.name}</Link><span className="text-slate-500">{r.user.name} · {r.user.email}</span><span className="text-slate-500">{formatDate(r.createdAt)}</span>
                </div>
                <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-1.5 text-sm font-bold text-violet-900" data-testid="firmpremium-plan">{plan.name} · {period === "YEARLY" ? "Yıllık" : "Aylık"} · {fmtTl(period === "YEARLY" ? plan.priceYearly : plan.priceMonthly)}</div>
                <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                  <div><dt className="inline text-slate-500">Sipariş no: </dt><dd className="inline font-mono font-bold">{r.orderNo}</dd></div>
                  <div><dt className="inline text-slate-500">Ödemedeki ad: </dt><dd className="inline font-semibold">{r.payerName}</dd></div>
                  {r.note && <div className="sm:col-span-2"><dt className="inline text-slate-500">Not: </dt><dd className="inline">{r.note}</dd></div>}
                  <div className="sm:col-span-2 text-xs text-slate-500">{activeTier(r.company) ? `Şu an aktif: ${nameOf(activeTier(r.company)!)} (bitiş ${formatDate(r.company.premiumUntil!)}). Onayda süre üstüne eklenir ve paket ${plan.name} olur.` : "Şu an aktif değil: onayda bugünden itibaren başlar."} Onay = +{days} gün.</div>
                </dl>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <form action={approveFirmPremium}><input type="hidden" name="id" value={r.id} />{bk}<button className="btn-primary" data-testid="firmpremium-approve">✓ Onayla (+{days} gün)</button></form>
                  <form action={rejectFirmPremium} className="flex flex-1 gap-2"><input type="hidden" name="id" value={r.id} />{bk}<input name="reason" placeholder="Ret sebebi (firmaya gösterilir)" className="input min-w-40 flex-1" /><button className="btn-danger" data-testid="firmpremium-reject">Reddet</button></form>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <form action={grantFirmPremiumManual} className="card space-y-2 p-5" data-testid="firmpremium-grant">
        <h2 className="font-bold">Manuel ver / uzat</h2>
        {bk}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input name="slug" required placeholder="Firma adresi (ör. /firma/ornek-firma ya da ornek-firma)" className="input flex-1" />
          <select name="tier" defaultValue="PROFESYONEL" className="input sm:w-44" aria-label="Paket" data-testid="grant-tier">{TIERS.map((t) => <option key={t} value={t}>{nameOf(t)}</option>)}</select>
          <input name="days" type="number" min={1} max={365} defaultValue={PERIOD_DAYS.MONTHLY} className="input sm:w-28" aria-label="Gün" />
          <button className="btn-primary">Ver</button>
        </div>
      </form>
      <div>
        <h2 className="mb-3 text-lg font-bold">Aktif paketli firmalar ({active.length})</h2>
        {!active.length && <Empty>Aktif paketli firma yok</Empty>}
        <div className="card divide-y divide-slate-100">
          {active.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 p-3 text-sm" data-testid="firmpremium-active-row">
              <Link href={`/firma/${c.slug}`} className="font-bold">{c.name}</Link><PremiumFirmBadge small tier={activeTier(c)!} /><span className="text-slate-500">bitiş {formatDate(c.premiumUntil!)}</span>
              <form action={revokeFirmPremium} className="ml-auto"><input type="hidden" name="companyId" value={c.id} />{bk}<button className="btn-outline !px-3 !py-1 text-xs text-rose-700" data-testid="firmpremium-revoke">Kaldır</button></form>
            </div>
          ))}
        </div>
      </div>
      {history.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-bold">Son kararlar</h2>
          <div className="card divide-y divide-slate-100 text-sm">
            {history.map((r) => <div key={r.id} className="flex flex-wrap gap-x-3 p-3"><b>{r.company.name}</b><span className="font-mono">{r.orderNo}</span><span className={r.status === "APPROVED" ? "text-brand-700" : "text-rose-700"}>{r.status === "APPROVED" ? `Onaylandı (${nameOf(parseTier(r.planTier) ?? "PROFESYONEL")} · ${parsePeriod(r.period) === "YEARLY" ? "yıllık" : "aylık"})` : `Reddedildi: ${r.rejectReason ?? ""}`}</span></div>)}
          </div>
        </div>
      )}
    </div>
  );
}


async function SampleContentAdmin({ error, message }: { error?: string; message?: string }) {
  const [total, samples] = await Promise.all([
    db.complaint.count({ where: { isSample: true } }),
    db.complaint.findMany({ where: { isSample: true }, orderBy: { createdAt: "desc" }, take: 12, include: { company: true, category: true } }),
  ]);
  return (
    <div className="space-y-5" data-testid="sample-content-admin">
      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold">🧪 300 örnek şikâyet içeriği</h2>
        <p className="text-sm leading-6 text-slate-600">Bu paket gerçek müşteri bildirimlerinden oluşmaz. Kurgusal adlar ve yalnızca demo amacıyla oluşturulmuş örnek firma kayıtları kullanılır. Yayında her kayıtta “ifşa şikayet var ceo için atanan şikayetler” etiketi ve küçük temsili içerik açıklaması görünür; örnek sayfalar arama motorlarına kapalıdır. Görüntülenme ve etkileşim sayaçları sıfırdan başlar.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3"><b className="block text-2xl tabular-nums">300</b><span className="text-xs text-slate-500">Hazır örnek kayıt</span></div>
          <div className="rounded-xl bg-slate-50 p-3"><b className="block text-2xl tabular-nums">{total}</b><span className="text-xs text-slate-500">Panele aktarılmış</span></div>
          <div className="rounded-xl bg-slate-50 p-3"><b className="block text-2xl tabular-nums">109</b><span className="text-xs text-slate-500">Görsel arama alanı (dosya değil)</span></div>
        </div>
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error === "onay" ? "İçe aktarmayı onaylamak için kutuyu işaretleyin." : error === "kategori" ? "Gerekli kategoriler veritabanında bulunamadı. Önce kategori tohumlamasını çalıştırın." : error}</p>}
        {message && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✓ {message} yeni örnek içerik onaylandı. Tekrar çalıştırmak mevcut kayıtları çoğaltmaz.</p>}
        <form action={importAndApproveSampleComplaints} className="space-y-3 border-t border-slate-100 pt-4">
          <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" name="confirm" value="yes" required className="mt-1" /> 300 kurgusal örnek içeriğin “ifşa şikayet var ceo için atanan şikayetler” etiketi ve temsili içerik açıklamasıyla onaylanıp demo firmalara bağlanmasını onaylıyorum.</label>
          <button className="btn-primary">Örneklerin tamamını panele aktar ve onayla</button>
        </form>
      </section>
      <section className="card space-y-3 p-4">
        <h3 className="font-bold">🖼️ 109 kayıt için görsel arama</h3>
        <p className="text-xs text-slate-500">Her bağlantı ilgili örnek başlığına göre görsel araması açar. Görseli kullanmadan önce telif/lisans ve içeriğe uygunluk kontrolü yap; bu bağlantılar görsel dosyası yüklemez.</p>
        <div className="max-h-96 space-y-2 overflow-y-auto">
          {samplePack.records.filter((r) => r.imageSearchTerm).map((r) => {
            const query = [r.title, r.category, "temsili fotoğraf"].join(" ");
            return <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2 text-sm"><span className="min-w-0 flex-1">{r.id} · {r.title}</span><a className="shrink-0 font-semibold text-indigo-700 underline" href={"https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(query)} target="_blank" rel="noreferrer">Görsel ara ↗</a></div>;
          })}
        </div>
      </section>
      <section className="card divide-y divide-slate-100">
        <div className="p-4 font-bold">Son eklenen örnekler</div>
        {!samples.length ? <p className="p-4 text-sm text-slate-500">Henüz örnek içerik aktarılmadı.</p> : samples.map((c) => <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"><div><Link href={"/sikayet/" + c.id} className="font-semibold text-indigo-700 hover:underline">{c.title}</Link><p className="text-xs text-slate-500">{c.company.name} · {c.category.name}</p></div><span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">ifşa şikayet var ceo için atanan şikayetler</span></div>)}
      </section>
    </div>
  );
}
