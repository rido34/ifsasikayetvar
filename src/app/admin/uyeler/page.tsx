import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import MemberEmailCenter from "@/components/admin/MemberEmailCenter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Üye Yönetimi ve Mesajlar" };

export default async function AdminUsers({ searchParams }: {
  searchParams: Promise<{ hata?: string; sonuc?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const rows = await db.user.findMany({
    where: { role: "USER" },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, email: true, createdAt: true, emailVerified: true, announceEmail: true, companyId: true },
  });
  const members = rows.map((u) => ({
    id: u.id, name: u.name, email: u.email, createdAt: u.createdAt.toISOString(),
    emailVerified: !!u.emailVerified, announceEmail: u.announceEmail !== false, company: !!u.companyId,
  }));
  return <MemberEmailCenter members={members} error={params.hata} result={params.sonuc} />;
}
