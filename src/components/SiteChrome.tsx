"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function SiteChrome({
  area,
  header,
  footer,
  quickLaunch,
}: {
  area: "header" | "footer";
  header?: ReactNode;
  footer?: ReactNode;
  quickLaunch?: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const isWorkspace =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/profil" ||
    pathname.startsWith("/profil/") ||
    pathname === "/firma-paneli" ||
    pathname.startsWith("/firma-paneli/");

  if (isWorkspace) return null;
  return area === "header" ? <>{header}</> : <>{footer}{quickLaunch}</>;
}
