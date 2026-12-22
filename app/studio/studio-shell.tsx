import Link from "next/link";
import type { ReactNode } from "react";
import { countInReview } from "../lib/blog/posts";
import { can, type StudioUser } from "../lib/studio/session";
import { BrandLogo } from "../components/brand-logo";
import { SignOutButton } from "./sign-out-button";

type Section = "posts" | "review" | "calendar" | "media" | "authors" | "newsletter" | "profile" | "security" | "team" | "editor";

export function StudioShell({ user, section, children }: { user: StudioUser; section: Section; children: ReactNode }) {
  const reviewCount = can.publish(user) && user.twoFactorEnabled ? countInReview() : 0;
  const sections = [
    { id: "posts", label: "Posts", href: "/studio" },
    ...(reviewCount > 0 ? [{ id: "review", label: `Needs review (${reviewCount})`, href: "/studio?status=review" }] : []),
    { id: "calendar", label: "Calendar", href: "/studio/calendar" },
    { id: "media", label: "Media", href: "/studio/media" },
    ...(can.publish(user) ? [{ id: "authors", label: "Authors", href: "/studio/authors" }] : []),
    ...(can.manageUsers(user) ? [{ id: "newsletter", label: "Newsletter", href: "/studio/newsletter" }] : []),
    { id: "profile", label: "Profile", href: "/studio/profile" },
    { id: "security", label: "Security", href: "/studio/security" },
    ...(can.manageUsers(user) ? [{ id: "team", label: "Team", href: "/studio/team" }] : []),
  ];
  return (
    <>
      <header className="studio-bar">
        <Link className="studio-brand" href="/studio">
          <BrandLogo className="floating-nav-logo" /> Studio
        </Link>
        <nav className="studio-nav" aria-label="Studio">
          {sections.map((item) => (
            <Link key={item.id} href={item.href} className={item.id === "review" ? "studio-nav-review" : undefined} aria-current={section === item.id ? "page" : undefined}>{item.label}</Link>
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
