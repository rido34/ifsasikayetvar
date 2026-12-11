import { db } from "@/lib/db";

export type Film = {
  id: string; title: string; year: string; genre: string; duration: string;
  synopsis: string; file: string; license: string; credit: string;
  source: string; licenseUrl: string; tagline: string;
  active?: boolean; featured?: boolean; posterUrl?: string;
};

export const films: Film[] = [
  { id: "big-buck-bunny", title: "Big Buck Bunny", year: "2008", genre: "Animasyon · Komedi · Aile", duration: "10 dk 35 sn", synopsis: "Ormanda huzurlu bir gün geçirmeye çalışan iri ve iyi kalpli bir tavşanın, üç yaramaz kemirgenle yaşadığı eğlenceli macera.", file: "big-buck-bunny.webm", license: "CC BY 3.0", credit: "© copyright 2008, Blender Foundation / www.bigbuckbunny.org", source: "https://peach.blender.org/about/", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", tagline: "Ormanda kahkaha dolu bir macera.", active: true, featured: true },
  { id: "sintel", title: "Sintel", year: "2010", genre: "Animasyon · Fantastik · Macera", duration: "14 dk 48 sn", synopsis: "Sintel, dost olduğu küçük ejderhayı bulmak için zorlu ve büyülü bir yolculuğa çıkar.", file: "sintel.webm", license: "CC BY 3.0", credit: "© copyright Blender Foundation | durian.blender.org", source: "https://durian.blender.org/", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", tagline: "Bir dostluğu bulmak için başlayan yolculuk.", active: true },
  { id: "tears-of-steel", title: "Tears of Steel", year: "2012", genre: "Bilim Kurgu · Aksiyon", duration: "12 dk 14 sn", synopsis: "Geleceğin Amsterdam'ında bilim insanları, insanlığın kaderini değiştirebilecek bir deney için bir araya gelir.", file: "tears-of-steel.mov", license: "CC BY 3.0", credit: "(CC) Blender Foundation | mango.blender.org", source: "https://mango.blender.org/", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", tagline: "Geleceğin kaderi bir deneyin ellerinde.", active: true },
  { id: "elephants-dream", title: "Elephants Dream", year: "2006", genre: "Animasyon · Bilim Kurgu", duration: "10 dk 53 sn", synopsis: "Proog ve Emo, sınırları belirsiz, gizemli bir makine dünyasında ilerlerken gerçeklik ve hayal arasındaki çizgi bulanıklaşır.", file: "elephants-dream.mov", license: "CC BY 2.5", credit: "© copyright 2006, Blender Foundation / Netherlands Media Art Institute / www.elephantsdream.org", source: "https://orange.blender.org/download/", licenseUrl: "https://creativecommons.org/licenses/by/2.5/", tagline: "Gizemli bir makine dünyasına yolculuk.", active: true },
  { id: "spring", title: "Spring", year: "2019", genre: "Animasyon · Fantastik · Aile", duration: "7 dk 44 sn", synopsis: "Bir çoban kız ve köpeği, yaşam döngüsünü korumak için kadim ruhlarla karşılaşır.", file: "spring.webm", license: "CC BY 4.0", credit: "© Blender Foundation | studio.blender.org", source: "https://studio.blender.org/films/spring/", licenseUrl: "https://creativecommons.org/licenses/by/4.0/", tagline: "Doğanın sırlarını koruyan büyülü bir hikâye.", active: true },
];

export async function getFilmCatalog(): Promise<Film[]> {
  try {
    const saved = await db.setting.findUnique({ where: { key: "tvFilmCatalog" } });
    if (saved?.value) {
      const parsed = JSON.parse(saved.value) as Film[];
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch { /* İlk kurulumda varsayılan katalog kullanılır. */ }
  return films;
}
