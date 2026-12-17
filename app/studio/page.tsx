import type { Metadata } from "next";
import Link from "next/link";
import { listStudioPosts } from "../lib/blog/posts";
import { listFolders } from "../lib/studio/media";
import { ImportMarkdown } from "./import-markdown";
import { requireStudioUser } from "../lib/studio/session";
import { LocalTime } from "./local-time";
import { newPost } from "./posts/actions";
import { StudioShell } from "./studio-shell";

export const metadata: Metadata = { title: "Posts" };

function statusLabel(status: string, publishedAt: Date | null) {
  if (status === "published" && publishedAt && publishedAt > new Date()) return "scheduled";
  return status;
}

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireStudioUser();
  const { status } = await searchParams;
  const all = listStudioPosts(user);
  const rows = status ? all.filter((post) => statusLabel(post.status, post.publishedAt) === status) : all;
  const filters = ["draft", "review", "scheduled", "published", "archived"];

  return (
    <StudioShell user={user} section="posts">
      <main className="studio-main" id="main">
        <div className="studio-head">
          <div>
            <h1>Posts</h1>
            <p>{all.length} {all.length === 1 ? "post" : "posts"}</p>
          </div>
          <div className="studio-toolbar-row">
            <ImportMarkdown folders={listFolders().folders.map(({ id, name }) => ({ id, name }))} />
            <form action={newPost}>
              <button className="studio-button studio-button--primary">New post</button>
            </form>
          </div>
        </div>
        <nav className="studio-toolbar-row" aria-label="Filter by status" style={{ marginBlockEnd: "1rem" }}>
          <Link className="studio-button studio-button--ghost" href="/studio" aria-current={!status ? "page" : undefined}>All</Link>
          {filters.map((filter) => (
            <Link key={filter} className="studio-button studio-button--ghost" href={`/studio?status=${filter}`} aria-current={status === filter ? "page" : undefined} style={{ textTransform: "capitalize" }}>{filter}</Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className="studio-card studio-empty">No posts here yet.</p>
        ) : (
          <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
            <table className="studio-table">
              <thead>
                <tr><th>Title</th><th>Status</th><th>Author</th><th>Updated</th></tr>
              </thead>
              <tbody>
                {rows.map((post) => {
                  const label = statusLabel(post.status, post.publishedAt);
                  return (
                    <tr key={post.id}>
                      <td>
                        <Link href={`/studio/posts/${post.id}`}><strong>{post.title || "Untitled"}</strong></Link>
                        <div className="studio-hint">/blog/{post.slug}{post.source !== "manual" && ` · from ${post.source}`}</div>
                      </td>
                      <td><span className={`studio-badge studio-badge--${label}`}>{label}</span></td>
                      <td>{post.authorName ?? "—"}</td>
                      <td><LocalTime iso={post.updatedAt.toISOString()} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </StudioShell>
  );
}
