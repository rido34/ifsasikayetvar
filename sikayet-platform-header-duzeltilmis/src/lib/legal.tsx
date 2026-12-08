import { CONTACT_PUBLIC_EMAIL, SITE_NAME, SUPPORT_EMAIL } from "@/config/site";

export const LEGAL: Record<string, { title: string; body: React.ReactNode }> = {
  kvkk: {
    title: "KVKK Aydınlatma Metni",
    body: (
      <>
        <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) uyarınca, veri sorumlusu sıfatıyla [ŞİRKET UNVANI] (“{SITE_NAME}”) olarak kişisel verilerinizi aşağıda açıklanan kapsamda işlemekteyiz.</p>
        <h2>1. İşlenen kişisel veriler</h2>
        <ul><li>Kimlik ve iletişim: ad soyad, e-posta adresi</li><li>Şikayet içeriği ve eklenen görseller</li><li>İşlem güvenliği: IP adresi, tarih-saat, tarayıcı bilgisi</li></ul>
        <h2>2. İşleme amaçları</h2>
        <p>[Avukat tarafından doldurulacak: üyelik yönetimi, şikayetlerin yayınlanması, 5651 sayılı Kanun kapsamındaki yükümlülükler, hukuki taleplerin yanıtlanması vb.]</p>
        <h2>3. Hukuki sebepler</h2>
        <p>[KVKK m.5 kapsamındaki hukuki sebepler avukat tarafından belirlenecektir.]</p>
        <h2>4. Aktarım</h2>
        <p>[Barındırma sağlayıcısı, yetkili kamu kurumları vb. aktarım alıcıları belirtilecektir. Yurt dışı sunucu kullanılıyorsa KVKK m.9 değerlendirilmelidir.]</p>
        <h2>5. Haklarınız (KVKK m.11)</h2>
        <p>Kişisel verilerinize ilişkin taleplerinizi {SUPPORT_EMAIL} veya {CONTACT_PUBLIC_EMAIL} adreslerine iletebilirsiniz. [Başvuru usulü avukat tarafından tamamlanacaktır.]</p>
      </>
    ),
  },
  gizlilik: {
    title: "Gizlilik Politikası",
    body: (
      <>
        <p>{SITE_NAME} gizliliğinize önem verir. Bu politika, sitemizi kullanırken hangi bilgilerin toplandığını ve nasıl korunduğunu açıklar.</p>
        <h2>Toplanan bilgiler</h2><p>[Üyelik bilgileri, şikayet içerikleri, log kayıtları. Avukat kontrolü gerekli.]</p>
        <h2>Bilgilerin korunması</h2><p>Şifreler geri döndürülemez şekilde (PBKDF2-SHA256 + rastgele tuz) saklanır. Şikayet metinlerindeki telefon, TC kimlik no ve IBAN gibi veriler otomatik maskelenir.</p>
        <h2>Saklama süreleri</h2><p>[5651 sayılı Kanun ve ilgili mevzuata göre saklama süreleri avukat tarafından belirlenecektir.]</p>
        <h2>İletişim</h2><p>{SUPPORT_EMAIL} veya {CONTACT_PUBLIC_EMAIL}</p>
      </>
    ),
  },
  "kullanim-kosullari": {
    title: "Kullanım Koşulları",
    body: (
      <>
        <p>{SITE_NAME}'ı kullanarak aşağıdaki koşulları kabul etmiş sayılırsınız.</p>
        <h2>1. Hizmetin niteliği</h2><p>{SITE_NAME}, 5651 sayılı Kanun kapsamında <b>yer sağlayıcıdır</b>. Şikayetler kullanıcılar tarafından yazılır; içeriklerin hukuki sorumluluğu yazan kullanıcıya aittir.</p>
        <h2>2. Yayın kuralları</h2>
        <ul>
          <li>Şikayetler gerçek bir tüketici deneyimine dayanmalıdır.</li>
          <li>Hakaret, küfür, tehdit ve iftira içeremez.</li>
          <li>Kişisel veriler (telefon, TC kimlik no, IBAN, adres vb.) paylaşılamaz.</li>
          <li>Reklam, spam ve rakip firmayı karalama amaçlı içerik yayınlanmaz.</li>
        </ul>
        <h2>3. Moderasyon</h2><p>Tüm şikayetler yayından önce incelenir. {SITE_NAME}, kurallara aykırı içerikleri yayınlamama, düzenleme veya kaldırma hakkını saklı tutar.</p>
        <h2>4. Firma hesapları</h2><p>[Firma sahiplenme ve cevap hakkı koşulları avukat tarafından tamamlanacaktır.]</p>
        <h2>5. Sorumluluğun sınırlandırılması</h2><p>[Avukat tarafından doldurulacak.]</p>
      </>
    ),
  },
  "cerez-politikasi": {
    title: "Çerez Politikası",
    body: (
      <>
        <p>{SITE_NAME} yalnızca sitenin çalışması için zorunlu çerezler kullanır.</p>
        <ul>
          <li><b>sh_session</b>: oturumunuzu açık tutar (zorunlu, 30 gün).</li>
          <li><b>cerez_onay</b>: çerez bildirimini gördüğünüzü hatırlar (1 yıl).</li>
        </ul>
        <p>Analiz veya reklam çerezi eklenirse bu metin ve açık rıza mekanizması güncellenmelidir. [Avukat kontrolü gerekli.]</p>
      </>
    ),
  },
};
