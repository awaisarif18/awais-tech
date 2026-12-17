import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { authorPath, creditCount, loadAuthors } from "../../lib/blog/authors";
import { getAuthor } from "../../lib/blog/authors";
import { can, requireStudioUser } from "../../lib/studio/session";
import { StudioShell } from "../studio-shell";
import { GuestAuthors } from "./authors-client";

export const metadata: Metadata = { title: "Authors" };

export default async function AuthorsPage() {
  const user = await requireStudioUser();
  if (!can.publish(user)) redirect("/studio");
  const { all } = loadAuthors();
  const team = all.filter((author) => !author.isGuest);
  const guests = all.filter((author) => author.isGuest).map((author) => {
    const row = getAuthor(author.id)!;
    return { id: author.id, displayName: row.displayName, jobTitle: row.jobTitle, bio: row.bio, avatar: row.avatar, links: row.links ?? {}, credits: creditCount(author.id) };
  });

  return (
    <StudioShell user={user} section="authors">
      <main className="studio-main" id="main" style={{ maxInlineSize: 820 }}>
        <div className="studio-head">
          <div>
            <h1>Authors</h1>
            <p>Everyone who can be credited on a post. Team members edit their own details on Profile.</p>
          </div>
        </div>
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <section className="studio-card" style={{ gap: "0.6rem" }}>
            <h2>Team</h2>
            {team.map((author) => (
              <div key={author.id} className="author-row author-row--plain">
                {author.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- studio thumbnail
                  <img src={author.avatar.url} alt="" />
                ) : <span className="author-row-initial" aria-hidden="true">{author.name.slice(0, 1)}</span>}
                <div>
                  <strong>{author.name}</strong>{author.isOwner && <> <span className="studio-badge">owner</span></>}
                  <div className="studio-hint">{author.jobTitle || "No job title"} · credited on {creditCount(author.id)} posts</div>
                </div>
                <Link className="studio-button studio-button--ghost" href={authorPath(author)} target="_blank">Author page ↗</Link>
              </div>
            ))}
          </section>
          <GuestAuthors guests={guests} />
        </div>
      </main>
    </StudioShell>
  );
}
