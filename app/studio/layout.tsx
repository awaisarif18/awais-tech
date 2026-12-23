import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../blog/blog.css";
import "./studio.css";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s | Studio" },
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: ReactNode }) {
  return <div className="studio">{children}</div>;
}
