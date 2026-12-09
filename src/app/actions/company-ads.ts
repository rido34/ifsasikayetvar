"use server";
import { requireAdmin } from "@/lib/session";
import { changeCompanyAdStatus } from "@/lib/company-ads";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function reviewCompanyAd(formData:FormData){
 await requireAdmin();
 const id=String(formData.get("id")||""); const status=String(formData.get("status")||"");
 const note=String(formData.get("note")||"").trim().slice(0,500);
 if(!/^ca[a-f0-9]{32}$/i.test(id)||!["APPROVED","REJECTED"].includes(status)) redirect("/admin/reklam/basvurular?error=invalid");
 const admin = await requireAdmin();
 await changeCompanyAdStatus(id,status as "APPROVED"|"REJECTED",note,admin.id);
 revalidatePath("/admin/reklam/basvurular"); revalidatePath("/firma-paneli");
 redirect("/admin/reklam/basvurular?saved=1");
}