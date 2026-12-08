/** Kategori kataloğu: mevcut 10 kaydın id/slug/ad/ikonu değişmez; yeniler eklenir. */

export type CategoryDef = {
  name: string;
  slug: string;
  icon: string;
  sortOrder: number;
  groupName: string;
  existing?: boolean;
};

export const catId = (slug: string) => "cat" + slug.replace(/[^a-z0-9]/gi, "");

export const CATEGORY_GROUPS = [
  "Alışveriş",
  "Finans",
  "İletişim & Dijital",
  "Kargo & Ulaşım",
  "Turizm & Konaklama",
  "Ev & Yaşam",
  "Yeme İçme",
  "Sağlık & Bakım",
  "Eğitim",
  "Kamu & Enerji",
  "Otomotiv",
  "Diğer",
] as const;

export type CategoryGroup = (typeof CATEGORY_GROUPS)[number];

/** Ana sayfada gösterilecek ilk N (sortOrder). */
export const HOME_CATEGORY_LIMIT = 12;

export const CATEGORIES: CategoryDef[] = [
  // Mevcut 10 — id/slug/ad/ikon canlıdakiyle aynı kalır
  { name: "E-ticaret", slug: "e-ticaret", icon: "🛒", sortOrder: 10, groupName: "Alışveriş", existing: true },
  { name: "Pazaryeri Siteleri", slug: "pazaryeri", icon: "🏪", sortOrder: 20, groupName: "Alışveriş" },
  { name: "Bankacılık ve Finans", slug: "banka", icon: "🏦", sortOrder: 30, groupName: "Finans", existing: true },
  { name: "GSM Operatörleri", slug: "gsm", icon: "📶", sortOrder: 40, groupName: "İletişim & Dijital" },
  { name: "İnternet Sağlayıcıları", slug: "internet", icon: "🌐", sortOrder: 50, groupName: "İletişim & Dijital" },
  { name: "Kargo ve Lojistik", slug: "kargo", icon: "📦", sortOrder: 60, groupName: "Kargo & Ulaşım", existing: true },
  { name: "Bahis & Şans Oyunları", slug: "bahis", icon: "🎲", sortOrder: 70, groupName: "Diğer" },
  { name: "Giyim & Ayakkabı", slug: "giyim", icon: "👗", sortOrder: 80, groupName: "Alışveriş" },
  { name: "Beyaz Eşya", slug: "beyaz-esya", icon: "🧺", sortOrder: 90, groupName: "Ev & Yaşam" },
  { name: "Belediye & Kamu", slug: "kamu", icon: "🏛️", sortOrder: 100, groupName: "Kamu & Enerji" },
  { name: "Yemek Sipariş", slug: "yemek-siparis", icon: "🛵", sortOrder: 110, groupName: "Yeme İçme" },
  { name: "Dolandırıcılık / Şüpheli Sayfalar", slug: "dolandiricilik", icon: "🚨", sortOrder: 120, groupName: "Diğer" },
  { name: "Telekomünikasyon", slug: "telekom", icon: "📱", sortOrder: 130, groupName: "İletişim & Dijital", existing: true },
  { name: "Turizm ve Seyahat", slug: "turizm", icon: "✈️", sortOrder: 140, groupName: "Turizm & Konaklama", existing: true },
  { name: "Elektronik", slug: "elektronik", icon: "💻", sortOrder: 150, groupName: "Ev & Yaşam", existing: true },
  { name: "Yeme İçme", slug: "yeme-icme", icon: "🍔", sortOrder: 160, groupName: "Yeme İçme", existing: true },
  { name: "Ulaşım", slug: "ulasim", icon: "🚌", sortOrder: 170, groupName: "Kargo & Ulaşım", existing: true },
  { name: "Sağlık", slug: "saglik", icon: "🏥", sortOrder: 180, groupName: "Sağlık & Bakım", existing: true },
  { name: "Eğitim", slug: "egitim", icon: "🎓", sortOrder: 190, groupName: "Eğitim", existing: true },
  { name: "Market & Zincir Mağazalar", slug: "market", icon: "🏬", sortOrder: 200, groupName: "Alışveriş" },
  { name: "İkinci El Alışveriş", slug: "ikinci-el", icon: "♻️", sortOrder: 210, groupName: "Alışveriş" },
  { name: "Kozmetik & Kişisel Bakım", slug: "kozmetik", icon: "💄", sortOrder: 220, groupName: "Alışveriş" },
  { name: "Evcil Hayvan", slug: "evcil-hayvan", icon: "🐾", sortOrder: 230, groupName: "Alışveriş" },
  { name: "Mobilya & Ev", slug: "mobilya", icon: "🛋️", sortOrder: 240, groupName: "Ev & Yaşam" },
  { name: "Cep Telefonu", slug: "cep-telefonu", icon: "📲", sortOrder: 250, groupName: "Ev & Yaşam" },
  { name: "Servis & Teknik Destek", slug: "servis", icon: "🔧", sortOrder: 260, groupName: "Ev & Yaşam" },
  { name: "Beyaz Eşya Servisi", slug: "beyaz-esya-servisi", icon: "🛠️", sortOrder: 270, groupName: "Ev & Yaşam" },
  { name: "Mobilya Montaj", slug: "mobilya-montaj", icon: "🪛", sortOrder: 280, groupName: "Ev & Yaşam" },
  { name: "Temizlik & Ev Hizmetleri", slug: "temizlik", icon: "🧹", sortOrder: 290, groupName: "Ev & Yaşam" },
  { name: "Kredi Kartı & Ödeme", slug: "odeme", icon: "💳", sortOrder: 300, groupName: "Finans" },
  { name: "Sigorta", slug: "sigorta", icon: "🛡️", sortOrder: 310, groupName: "Finans" },
  { name: "Bireysel Emeklilik", slug: "bireysel-emeklilik", icon: "📈", sortOrder: 320, groupName: "Finans" },
  { name: "Kripto & Yatırım", slug: "kripto", icon: "🪙", sortOrder: 330, groupName: "Finans" },
  { name: "Dijital Platform & Yayın", slug: "dijital-platform", icon: "📺", sortOrder: 340, groupName: "İletişim & Dijital" },
  { name: "Sosyal Medya", slug: "sosyal-medya", icon: "💬", sortOrder: 350, groupName: "İletişim & Dijital" },
  { name: "Oyun & Uygulama", slug: "oyun", icon: "🎮", sortOrder: 360, groupName: "İletişim & Dijital" },
  { name: "Yazılım & SaaS", slug: "yazilim", icon: "☁️", sortOrder: 370, groupName: "İletişim & Dijital" },
  { name: "Seri İlan Siteleri", slug: "seri-ilan", icon: "📋", sortOrder: 380, groupName: "İletişim & Dijital" },
  { name: "İş İlanları & İK", slug: "is-ilanlari", icon: "💼", sortOrder: 390, groupName: "İletişim & Dijital" },
  { name: "Havayolları", slug: "havayollari", icon: "🛫", sortOrder: 400, groupName: "Kargo & Ulaşım" },
  { name: "Otobüs Firmaları", slug: "otobus", icon: "🚍", sortOrder: 410, groupName: "Kargo & Ulaşım" },
  { name: "Araç Kiralama", slug: "arac-kiralama", icon: "🔑", sortOrder: 420, groupName: "Turizm & Konaklama" },
  { name: "Otel & Konaklama", slug: "otel", icon: "🏨", sortOrder: 430, groupName: "Turizm & Konaklama" },
  { name: "Vize & Danışmanlık", slug: "vize", icon: "🛂", sortOrder: 440, groupName: "Turizm & Konaklama" },
  { name: "Bilet & Etkinlik", slug: "bilet", icon: "🎫", sortOrder: 450, groupName: "Turizm & Konaklama" },
  { name: "Restoran & Kafe", slug: "restoran", icon: "☕", sortOrder: 460, groupName: "Yeme İçme" },
  { name: "Gıda & İçecek", slug: "gida", icon: "🧃", sortOrder: 470, groupName: "Yeme İçme" },
  { name: "Otomotiv & Bayi", slug: "otomotiv", icon: "🚗", sortOrder: 480, groupName: "Otomotiv" },
  { name: "Emlak & İnşaat", slug: "emlak", icon: "🏠", sortOrder: 490, groupName: "Kamu & Enerji" },
  { name: "Toplu Konut (TOKİ)", slug: "toki", icon: "🏗️", sortOrder: 500, groupName: "Kamu & Enerji" },
  { name: "Elektrik", slug: "elektrik", icon: "⚡", sortOrder: 510, groupName: "Kamu & Enerji" },
  { name: "Doğalgaz", slug: "dogalgaz", icon: "🔥", sortOrder: 520, groupName: "Kamu & Enerji" },
  { name: "Su", slug: "su", icon: "💧", sortOrder: 530, groupName: "Kamu & Enerji" },
  { name: "Üniversite", slug: "universite", icon: "🏫", sortOrder: 540, groupName: "Eğitim" },
  { name: "Eczane & İlaç", slug: "eczane", icon: "💊", sortOrder: 550, groupName: "Sağlık & Bakım" },
  { name: "Spor Salonu", slug: "spor-salonu", icon: "🏋️", sortOrder: 560, groupName: "Sağlık & Bakım" },
  { name: "Organizasyon & Düğün", slug: "organizasyon", icon: "💒", sortOrder: 570, groupName: "Diğer" },
  { name: "Eğlence & Kültür", slug: "eglence", icon: "🎭", sortOrder: 580, groupName: "Diğer" },
  { name: "İstenmeyen Arama", slug: "istenmeyen-arama", icon: "📵", sortOrder: 590, groupName: "Diğer" },
  { name: "Diğer", slug: "diger", icon: "📁", sortOrder: 600, groupName: "Diğer" },
];

export function groupCategories<T extends { groupName?: string | null; name: string }>(cats: T[]) {
  const map = new Map<string, T[]>();
  for (const g of CATEGORY_GROUPS) map.set(g, []);
  for (const c of cats) {
    const g = c.groupName && map.has(c.groupName) ? c.groupName : "Diğer";
    map.get(g)!.push(c);
  }
  return [...map.entries()].filter(([, list]) => list.length > 0);
}

const TR_MAP: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
export function searchNorm(s: string) {
  return s.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (c) => TR_MAP[c] || c);
}

export function categoryMatches(cat: { name: string; slug?: string; groupName?: string | null }, q: string) {
  const n = searchNorm(q.trim());
  if (!n) return true;
  return [cat.name, cat.slug || "", cat.groupName || ""].some((v) => searchNorm(v).includes(n));
}
