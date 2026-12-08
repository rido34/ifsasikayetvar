// Türkçe karakterlerden ve büyük/küçük harften bağımsız arama.
// SQLite LIKE yalnızca ASCII için büyük/küçük harf duyarsızdır; bu yüzden hem kayıtlar hem sorgu
// aynı şekilde normalize edilir ("Şikayet", "SIKAYET", "şikayet" → "sikayet"; "İSTANBUL" → "istanbul").
export function normalizeTr(s: string): string {
  return s
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .toLowerCase()
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
