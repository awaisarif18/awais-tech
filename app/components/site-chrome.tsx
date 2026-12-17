"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Hides the site navigation and background inside the studio. */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/studio" || pathname.startsWith("/studio/")) return null;
  return children;
}
