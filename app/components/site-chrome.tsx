"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides the site navigation and background inside the studio. The homepage has a sky of its own, so it skips the background. */
export function SiteChrome({ children, exceptHome = false }: { children: ReactNode; exceptHome?: boolean }) {
  const pathname = usePathname();
  if (pathname === "/studio" || pathname.startsWith("/studio/")) return null;
  if (exceptHome && pathname === "/") return null;
  return children;
}
