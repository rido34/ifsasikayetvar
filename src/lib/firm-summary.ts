import { notifyCompanyMembers } from "@/lib/notify";
import { getSetting, setSetting } from "@/lib/verified-server";
import { previousMonthTR } from "@/lib/firm-summary-pure";
import { monthlyFirmStats, paidCompanyIds } from "@/lib/rawdb";

/**
 * Standart ve üstü aktif paketli her firmaya, geçen ayın özetini (yayınlanan / cevaplanan / çözülen / bekleyen) sitede bildirir
 * (e-posta gönderimi açıksa e-postayla da). Firma başına ay başına BİR kez: Setting "monthlySummary_<firmaId>" = "YYYY-MM".
 */
export async function sendMonthlySummaries(now: number = Date.now()): Promise<{ month: string; sent: number; skipped: number }> {
  const pm = previousMonthTR(now);
  let sent = 0, skipped = 0;
  for (const c of await paidCompanyIds()) {
    const key = `monthlySummary_${c.id}`;
    if ((await getSetting(key)) === pm.key) { skipped++; continue; }
    const st = await monthlyFirmStats(c.id, pm.start, pm.end);
    await setSetting(key, pm.key); // önce işaretle: eşzamanlı ikinci çağrı çift bildirim göndermesin
    await notifyCompanyMembers(c.id, {
      type: "FIRM_MONTHLY_SUMMARY",
      title: `${pm.label} özeti`,
      body: `${pm.label}: ${st.published} şikayet yayınlandı, bunların ${st.answered} tanesine cevap verildi; ${st.resolved} şikayet çözüldü. Şu an cevap bekleyen ${st.waiting} şikayet var.`,
      link: "/firma-paneli",
    });
    sent++;
  }
  return { month: pm.label, sent, skipped };
}
