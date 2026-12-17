import Link from "next/link";
import type { ReactNode } from "react";
import type { StudioUser } from "../lib/studio/session";
import { BrandLogo } from "../components/brand-logo";
import { SignOutButton } from "./sign-out-button";

const sections = [
  { id: "posts", label: "Posts", href: "/studio" },
  { id: "media", label: "Media", href: "/studio/media" },
  { id: "security", label: "Security", href: "/studio/security" },
] as const;

export function StudioShell({ user, section, children }: { user: StudioUser; section: (typeof sections)[number]["id"] | "editor"; children: ReactNode }) {
  return (
    <>
      <header className="studio-bar">
        <Link className="studio-brand" href="/studio">
          <BrandLogo className="floating-nav-logo" /> Studio
        </Link>
        <nav className="studio-nav" aria-label="Studio">
          {sections.map((item) => (
            <Link key={item.id} href={item.href} aria-current={section === item.id ? "page" : undefined}>{item.label}</Link>
          ))}
          <Link href="/blog" target="_blank">View blog</Link>
        </nav>
        <div className="studio-user">
          <span>{user.name} · <span className="studio-badge">{user.role}</span></span>
          <SignOutButton />
        </div>
      </header>
      {children}
    </>
  );
}
