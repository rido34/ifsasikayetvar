import { notFound } from "next/navigation";
import { LEGAL } from "@/lib/legal";
import { LawyerNotice } from "@/components/Notice";
import PageFrame from "@/components/PageFrame";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ sayfa: string }> }) {
  return { title: LEGAL[(await params).sayfa]?.title || "Yasal" };
}

export default async function Legal({ params }: { params: Promise<{ sayfa: string }> }) {
  const doc = LEGAL[(await params).sayfa];
  if (!doc) notFound();
  return (
    <PageFrame page="legal"><div className="mx-auto max-w-3xl px-4 py-10">
      <LawyerNotice />
      <h1 className="text-3xl font-extrabold">{doc.title}</h1>
      <p className="mt-1 text-sm text-slate-400">Son güncelleme: [TARİH]</p>
      <div className="prose-legal card mt-6 p-6 md:p-8">{doc.body}</div>
    </div></PageFrame>
  );
}
