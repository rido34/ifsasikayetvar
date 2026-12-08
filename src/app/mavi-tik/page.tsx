import Link from "next/link";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { canInteract } from "@/lib/access";
import { SITE_NAME } from "@/config/site";
import BlueTick, { VerifiedBadge } from "@/components/BlueTick";
import BlueTickRequestForm from "@/components/forms/BlueTickRequestForm";
import { BLUETICK_DAYS, FEATURE_DAYS, REMINDERS_PER_MONTH, isVerified, validShopierUrl } from "@/lib/verified";
import { MAX_PHOTOS, MAX_PHOTOS_VERIFIED } from "@/lib/media";
import { SHOPIER_KEY, getPriceTl, getSetting } from "@/lib/verified-server";

export async function generateMetadata() {
  const price = await getPriceTl();
  return {
    title: "Doğrulanmış Üye (Mavi Tik)",
    description: `${SITE_NAME} Doğrulanmış üye paketi: adının yanında mavi tik, öncelikli moderasyon ve destek, öne çıkan şikayet, firma hatırlatması, özel profil. Aylık ${price} TL.`,
  };
}
export const dynamic = "force-dynamic";

const fmtDate = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(d);

const PERKS: { icon: string; title: string; text: string }[] = [
  { icon: "tick", title: "Adının yanında mavi tik + rozet", text: "Şikayetlerinde, yorumlarında ve profilinde adının yanında mavi tik; herkese açık profilinde “Doğrulanmış üye” rozeti." },
  { icon: "⏫", title: "Öncelikli moderasyon", text: "Yönetim panelindeki onay sırasında şikayetlerin üst sırada ve rozetli listelenir; yorumların da moderatör onayı beklemeden hemen yayınlanır (kişisel veriler yine otomatik gizlenir). Onay süresi garanti edilmez; içerik kuralları herkes için aynıdır." },
  { icon: "🎧", title: "Öncelikli destek", text: "Yönetime doğrudan mesaj gönder; mesajların panelde “Öncelikli destek” bölümünde en üstte görünür, cevap sitede bildirimle gelir." },
  { icon: "⭐", title: "Ayda 1 kez “Öne çıkan” şikayet", text: `Yayındaki şikayetlerinden birini ${FEATURE_DAYS} gün boyunca ana sayfada ve şikayet listelerinin başında “Öne çıkan” etiketiyle göster. Hak her ayın 1’inde yenilenir.` },
  { icon: "🔔", title: `Firmaya hatırlatma (ayda ${REMINDERS_PER_MONTH})`, text: "Cevapsız kalan şikayetin için, firmanın onaylı hesabına “cevap bekleniyor” hatırlatması gönder (hesabı varsa; e-posta bildirimi yalnızca e-posta gönderimi açıksa gider)." },
  { icon: "🎨", title: "Özel profil", text: "Kapak fotoğrafı yükle, avatarına renkli halka ver ve kazandığın rozetlerden 3’ünü profil vitrininde sergile." },
  { icon: "📷", title: "Daha fazla fotoğraf", text: `Şikayet başına ${MAX_PHOTOS_VERIFIED} fotoğraf ekle (normal üyelerde ${MAX_PHOTOS}).` },
];

export default async function BlueTickPage() {
  const user = await currentUser();
  const price = await getPriceTl();
  const raw = await getSetting(SHOPIER_KEY);
  const shopier = raw ? validShopierUrl(raw) : null;
  const me = user ? await db.user.findUnique({ where: { id: user.id }, select: { name: true, verifiedUntil: true } }) : null;
  const requests = user ? await db.blueTickRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 1 }) : [];
  const last = requests[0];
  const active = me ? isVerified(me.verifiedUntil) : false;
  const pending = last?.status === "PENDING";
  const rejected = last?.status === "REJECTED";
  const ready = !!user && canInteract(user) && user.role !== "ADMIN";

  const buy = shopier ? (
    <a href={shopier} target="_blank" rel="noopener noreferrer" className="btn-primary w-full !bg-sky-600 hover:!bg-sky-700" data-testid="bluetick-buy">
      {active ? "Süreyi uzat" : "Satın al"} · {price} TL
    </a>
  ) : (
    <button type="button" disabled className="btn-primary w-full !bg-slate-400" data-testid="bluetick-buy-soon">Yakında</button>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-sky-500 to-cyan-400 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white shadow"><BlueTick className="h-9 w-9" /></span>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">Doğrulanmış üye</span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">Sesin daha güvenilir duyulsun</h1>
        <p className="mt-2 text-sm text-sky-50 sm:text-base">Mavi tik, öncelikli moderasyon ve destek, öne çıkan şikayet, firma hatırlatması ve özel profil.</p>
        <div className="mt-5 flex items-end gap-1.5">
          <span className="text-5xl font-extrabold" data-testid="bluetick-price">{price} TL</span>
          <span className="pb-1.5 text-sm font-semibold text-sky-50">/ ay</span>
        </div>
      </section>

      <section className="card divide-y divide-slate-100">
        {PERKS.map((p) => (
          <div key={p.title} className="flex gap-3 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-xl">{p.icon === "tick" ? <BlueTick className="h-6 w-6" /> : p.icon}</span>
            <div><h2 className="font-bold">{p.title}</h2><p className="mt-0.5 text-sm text-slate-600">{p.text}</p></div>
          </div>
        ))}
        <div className="p-4 text-xs text-slate-500">
          <b>Anonim paylaşımlar:</b> “Anonim olarak yayınla” seçtiğin şikayetlerde adın ve mavi tik gösterilmez; anonimliğin korunur.
        </div>
      </section>

      <section className="card space-y-4 p-5" data-testid="bluetick-panel">
        {active && me?.verifiedUntil && (
          <div className="rounded-xl bg-sky-50 p-3 text-sm text-sky-900" data-testid="bluetick-active">
            <VerifiedBadge /> <span className="ml-1">Mavi tikin <b>{fmtDate(me.verifiedUntil)}</b> tarihine kadar geçerli. Ödeme yaparsan süre bu tarihin üstüne eklenir ({BLUETICK_DAYS} gün).</span>
          </div>
        )}

        {!user ? (
          <>
            <p className="text-sm text-slate-600">Mavi tik almak için üye olmalı ve giriş yapmalısın.</p>
            <Link href="/giris?next=/mavi-tik" className="btn-primary w-full" data-testid="bluetick-login">Giriş yap</Link>
            <p className="text-center text-xs text-slate-500">Hesabın yok mu? <Link href="/kayit" className="font-semibold text-brand-700">Ücretsiz üye ol</Link></p>
          </>
        ) : user.role === "ADMIN" ? (
          <p className="text-sm text-slate-600">Yönetici hesapları için mavi tik gerekmez.</p>
        ) : !ready ? (
          <p className="text-sm text-slate-600">Başvuru için önce e-posta adresini doğrulamalısın.</p>
        ) : (
          <>
            <div>
              <h2 className="flex items-center gap-2 font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-sky-600 text-xs text-white">1</span> Shopier’den öde</h2>
              <p className="mb-3 mt-1 text-sm text-slate-600">Ödeme güvenli şekilde Shopier üzerinden alınır; kart bilgilerin bu sitede girilmez ve saklanmaz. Bağlantı yeni sekmede açılır.</p>
              {buy}
              {!shopier && <p className="mt-2 text-xs text-slate-500">Ödeme bağlantısı çok yakında burada olacak.</p>}
            </div>
            <div>
              <h2 className="flex items-center gap-2 font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-sky-600 text-xs text-white">2</span> Ödemeyi yaptım</h2>
              {pending ? (
                <div className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900" data-testid="bluetick-pending">
                  Başvurun inceleniyor (sipariş no: <b>{last!.orderNo}</b>). Sonuçlanınca sana bildirim göndereceğiz.
                </div>
              ) : !shopier ? (
                <p className="mt-1 text-sm text-slate-500">Ödeme açıldığında, ödemeden sonra buradan başvuru formunu dolduracaksın.</p>
              ) : (
                <>
                  <p className="mb-3 mt-1 text-sm text-slate-600">Ödemeyi tamamladıktan sonra Shopier sipariş numaranı gönder. Ödemeyi kontrol edip mavi tikini manuel olarak açıyoruz.</p>
                  {rejected && last && (
                    <div className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" data-testid="bluetick-rejected">Son başvurun onaylanmadı: {last.rejectReason || "Ödeme doğrulanamadı."} Bilgileri kontrol edip yeniden başvurabilirsin.</div>
                  )}
                  <BlueTickRequestForm defaultName={me?.name} />
                </>
              )}
            </div>
          </>
        )}
      </section>

      <section className="card space-y-2 p-5 text-sm text-slate-600" data-testid="bluetick-legal">
        <p className="font-semibold text-slate-800">Abonelik otomatik yenilenmez; her ay yeniden ödeme gerekir.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Mavi tik ayrıcalıkları (öne çıkarma, firma hatırlatması, kapak/halka/vitrin, ek fotoğraf, öncelikli destek) yalnızca mavi tik aktifken kullanılır; süre bitince kapanır. Kullandığın kotalar ayın 1’inde yenilenir.</li>
          <li>Her ödeme {BLUETICK_DAYS} gün mavi tik verir. Süre bitince mavi tik kendiliğinden kapanır; bitmeden yaklaşık 3 gün önce sitede bildirim alırsın.</li>
          <li>Mavi tik, içerik kurallarının dışında bir ayrıcalık tanımaz. Kurallara aykırı içerikler mavi tikli üyelerde de yayınlanmaz veya kaldırılır; kurallara tekrar tekrar aykırı davranılırsa mavi tik iptal edilebilir.</li>
          <li>Şikayetlerin ve yorumların olumlu ya da olumsuz sonuçlanmasını, firmaların cevap vermesini etkilemez.</li>
          <li>Sorun yaşarsan <Link href="/iletisim" className="font-semibold text-brand-700">İletişim</Link> sayfasından yaz.</li>
        </ul>
      </section>
    </div>
  );
}
