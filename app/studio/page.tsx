import type { Metadata } from "next";
import Link from "next/link";
import { listStudioPosts } from "../lib/blog/posts";
import { listFolders } from "../lib/studio/media";
import { ImportMarkdown } from "./import-markdown";
import { requireStudioUser } from "../lib/studio/session";
import { loadAuthors } from "../lib/blog/authors";
import { NewPost } from "./new-post";
import { PostsTable } from "./posts-table";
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
  const authors = loadAuthors();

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
            <NewPost />
          </div>
        </div>
        <nav className="studio-toolbar-row" aria-label="Filter by status" style={{ marginBlockEnd: "1rem" }}>
          <Link className="studio-button studio-button--ghost" href="/studio" aria-current={!status ? "page" : undefined}>All</Link>
          {filters.map((filter) => (
            <Link key={filter} className="studio-button studio-button--ghost" href={`/studio?status=${filter}`} aria-current={status === filter ? "page" : undefined} style={{ textTransform: "capitalize" }}>{filter}</Link>
          ))}
        </nav>
        <PostsTable rows={rows.map((post) => ({
          id: post.id, title: post.title, slug: post.slug, label: statusLabel(post.status, post.publishedAt), source: post.source,
          updatedAt: post.updatedAt.toISOString(), createdAt: post.createdAt.toISOString(), writerName: post.writerName,
          authors: authors.credited(post.authorIds).map((author) => ({ id: author.id, name: author.name })),
          words: post.words, problems: post.problems, warnings: post.warnings, missingAlt: post.missingAlt, hasPending: post.hasPending, featured: post.featured,
          views: post.views, openComments: post.openComments,
          series: post.seriesName && `${post.seriesName}, part ${post.seriesPart ?? "–"}`,
        }))} />
      </main>
    </StudioShell>
  );
}
