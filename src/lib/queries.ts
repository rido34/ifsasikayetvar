
export const cardInclude = {
  company: { select: { name: true, slug: true } },
  category: { select: { name: true } },
  user: { select: { id: true, name: true, avatarKey: true, avatarStyle: true, verifiedUntil: true } },
  _count: { select: { comments: { where: { status: "APPROVED" } } } },
  replies: { where: { isCompany: true }, select: { id: true }, take: 1 },
} as const;
