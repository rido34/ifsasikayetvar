"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, className = "btn-primary", disabled = false }: { children: React.ReactNode; className?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending || disabled} className={className}>{pending ? "Gönderiliyor…" : children}</button>;
}
