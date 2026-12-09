"use server";

import { currentUser, requireAdmin } from "@/lib/session";
import { checkRate } from "@/lib/ratelimit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { decideWalletTopUp, saveAdPlacementPrice, submitWalletTopUp } from "@/lib/company-wallet";

export async function requestCompanyWalletTopUp(fd: FormData) {
  const user = await currentUser();
  if (!user || !user.companyId || !user.company?.claimed) redirect("/giris?next=%2Ffirma-paneli");
  const limited = await checkRate("walletTopUp", `u:${user.id}`);
  if (limited) redirect("/firma-paneli?cuzdanHata=" + encodeURIComponent(limited));
  const rawAmount = String(fd.get("amount") || "").trim().replace(",", ".");
  const amount = Number(rawAmount);
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(rawAmount) || !Number.isFinite(amount) || amount < 100 || amount > 1000000) {
    redirect("/firma-paneli?cuzdanHata=" + encodeURIComponent("Yükleme tutarı 100 TL ile 1.000.000 TL arasında olmalıdır."));
  }
  const reference = String(fd.get("paymentReference") || "").trim().replace(/\s+/g, " ").slice(0, 100);
  const note = String(fd.get("note") || "").trim().slice(0, 300);
  if (reference.length < 4) redirect("/firma-paneli?cuzdanHata=" + encodeURIComponent("Ödeme dekontu veya işlem referansını girin."));
  try {
    await submitWalletTopUp({ companyId: user.companyId, userId: user.id, amountKurus: Math.round(amount * 100), paymentReference: reference, note });
  } catch {
    redirect("/firma-paneli?cuzdanHata=" + encodeURIComponent("Bu ödeme referansı daha önce kullanılmış olabilir."));
  }
  revalidatePath("/firma-paneli");
  redirect("/firma-paneli?cuzdanOk=1");
}

export async function reviewCompanyWalletTopUp(fd: FormData) {
  const admin = await requireAdmin();
  const id = String(fd.get("id") || "");
  const decision = String(fd.get("decision") || "");
  if (!/^wtu[a-f0-9]{32}$/i.test(id) || !["APPROVE", "REJECT"].includes(decision)) redirect("/admin/cuzdan?error=invalid");
  const note = String(fd.get("note") || "").trim().slice(0, 300);
  await decideWalletTopUp({ id, adminId: admin.id, approve: decision === "APPROVE", note });
  revalidatePath("/admin/cuzdan");
  revalidatePath("/firma-paneli");
  redirect("/admin/cuzdan?saved=1");
}

export async function saveCompanyAdPrice(fd: FormData) {
  const admin = await requireAdmin();
  const placement = String(fd.get("placement") || "");
  const raw = String(fd.get("price") || "").trim().replace(",", ".");
  const price = Number(raw);
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(raw) || !Number.isFinite(price) || price < 0 || price > 1000000) redirect("/admin/cuzdan?error=price");
  try {
    await saveAdPlacementPrice({ placement, pricePerDayKurus: Math.round(price * 100), adminId: admin.id });
  } catch {
    redirect("/admin/cuzdan?error=placement");
  }
  revalidatePath("/admin/cuzdan");
  redirect("/admin/cuzdan?saved=1");
}
