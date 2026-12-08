export function LawyerNotice() {
  return (
    <div className="mb-6 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
      ⚠️ TASLAK METİN — AVUKAT KONTROLÜ GEREKLİ. Bu metin yer tutucudur, hukuki geçerliliği yoktur. Yayına almadan önce bir
      avukat tarafından hazırlanmalı / onaylanmalıdır.
    </div>
  );
}

export function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state) return null;
  if (state.error) return <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{state.error}</div>;
  if (state.ok) return <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">{state.ok}</div>;
  return null;
}
