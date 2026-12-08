import { db } from "./db";

export async function companyStats(companyId: string) {
  const approved = await db.complaint.findMany({
    where: { companyId, status: "APPROVED" },
    select: { resolved: true, rating: true, replies: { where: { isCompany: true }, select: { id: true }, take: 1 } },
  });
  const total = approved.length;
  const answered = approved.filter((c) => c.replies.length > 0).length;
  const resolved = approved.filter((c) => c.resolved).length;
  const ratings = approved.map((c) => c.rating).filter((r): r is number => r != null);
  const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  return {
    total,
    answered,
    resolved,
    responseRate: total ? Math.round((answered / total) * 100) : 0,
    avgRating,
  };
}
