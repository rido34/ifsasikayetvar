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
  const [totalMembers, rows] = await Promise.all([
    db.user.count({ where: { role: "USER", companyId: null } }),
    db.user.findMany({
      where: { role: "USER", companyId: null },
      orderBy: { createdAt: "desc" },
      take: 500,
      select: { id: true, name: true, email: true, createdAt: true, emailVerified: true, announceEmail: true },
    }),
  ]);
  const members = rows.map((u) => ({
    id: u.id, name: u.name, email: u.email, createdAt: u.createdAt.toISOString(),
    emailVerified: !!u.emailVerified, announceEmail: u.announceEmail !== false, company: false,
  }));
  return <MemberEmailCenter members={members} totalMembers={totalMembers} error={params.hata} result={params.sonuc} />;
}
