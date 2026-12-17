import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { getAuth } from "../../lib/auth";
import { authorPath, getProfile } from "../../lib/blog/authors";
import { getDb } from "../../lib/db";
import { session } from "../../lib/db/schema";
import { listMedia, mediaUrl } from "../../lib/studio/media";
import { requireStudioUser } from "../../lib/studio/session";
import { LocalTime } from "../local-time";
import { StudioShell } from "../studio-shell";
import { ProfileForm, SignOutOthers } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

/** A short, readable device name from a user agent string. */
function device(userAgent: string | null) {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Chrome\//.test(userAgent) ? "Chrome" : /Firefox\//.test(userAgent) ? "Firefox" : /Safari\//.test(userAgent) ? "Safari" : "Browser";
  const system = /Windows/.test(userAgent) ? "Windows" : /Android/.test(userAgent) ? "Android" : /iPhone|iPad/.test(userAgent) ? "iOS" : /Mac OS/.test(userAgent) ? "macOS" : /Linux/.test(userAgent) ? "Linux" : "";
  return [browser, system].filter(Boolean).join(" on ");
}

export default async function ProfilePage() {
  const user = await requireStudioUser();
  const profile = getProfile(user.id);
  const current = await getAuth().api.getSession({ headers: await headers() });
  const sessions = getDb().select().from(session).where(eq(session.userId, user.id)).orderBy(desc(session.updatedAt)).all()
    .filter((row) => row.expiresAt > new Date());
  const library = listMedia(60).map((item) => ({ id: item.id, url: mediaUrl(item) }));

  return (
    <StudioShell user={user} section="profile">
      <main className="studio-main" id="main" style={{ maxInlineSize: 760 }}>
        <div className="studio-head">
          <div>
            <h1>Profile</h1>
            <p>{user.email} · {user.role}</p>
          </div>
          {profile && <Link className="studio-button studio-button--ghost" href={authorPath(profile)} target="_blank">Author page ↗</Link>}
        </div>
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <ProfileForm
            library={library}
            profile={{
              displayName: profile?.displayName ?? user.name,
              jobTitle: profile?.jobTitle ?? "",
              bio: profile?.bio ?? "",
              avatar: profile?.avatar ?? null,
              links: profile?.links ?? {},
            }}
          />
          <section className="studio-card">
            <h2>Where you’re signed in</h2>
            <ul className="profile-sessions">
              {sessions.map((row) => (
                <li key={row.id}>
                  <strong>{device(row.userAgent)}</strong>
                  {row.id === current?.session.id && <> <span className="studio-badge studio-badge--published">this device</span></>}
                  <div className="studio-hint">{row.ipAddress || "Unknown IP"} · last active <LocalTime iso={row.updatedAt.toISOString()} /></div>
                </li>
              ))}
            </ul>
            <div><SignOutOthers count={sessions.filter((row) => row.id !== current?.session.id).length} /></div>
          </section>
        </div>
      </main>
    </StudioShell>
  );
}
