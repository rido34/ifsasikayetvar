"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function SiteChrome({ header, footer, quickLaunch }: { header: ReactNode; footer: ReactNode; quickLaunch: ReactNode }) {
  const pathname = usePathname() || "/";
  const isWorkspace = pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/profil" || pathname.startsWith("/profil/") || pathname === "/firma-paneli" || pathname.startsWith("/firma-paneli/");
  if (isWorkspace) return null;
  return <>{header}{footer}{quickLaunch}</>;
}
