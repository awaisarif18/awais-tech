"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LocalTime } from "./local-time";
import { duplicatePostAction } from "./posts/actions";

export type PostRowView = {
  id: string;
  title: string;
  slug: string;
  label: string;
  source: string;
  updatedAt: string;
  createdAt: string;
  writerName: string | null;
  authors: { id: string; name: string }[];
  words: number;
  problems: number;
  warnings: number;
  missingAlt: boolean;
  hasPending: boolean;
  featured: boolean;
  /** Null until someone who allowed analytics has read it. */
  views: { week: number; month: number; total: number } | null;
  openComments: number;
  /** "Name, part 2", or empty. */
  series: string;
};

export function PostsTable({ rows }: { rows: PostRowView[] }) {
  const [query, setQuery] = useState("");
  const [author, setAuthor] = useState("");
  const [sort, setSort] = useState<"updated" | "created" | "title" | "views">("updated");
  const router = useRouter();
  const [copying, setCopying] = useState("");
  const [error, setError] = useState("");
  const authorOptions = useMemo(() => [...new Map(rows.flatMap((row) => row.authors).map((item) => [item.id, item.name])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [rows]);

  const visible = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return rows
      .filter((row) => !author || row.authors.some((item) => item.id === author))
      .filter((row) => words.every((word) => `${row.title} ${row.slug}`.toLowerCase().includes(word)))
      .sort(sort === "title" ? (a, b) => a.title.localeCompare(b.title) : sort === "created" ? (a, b) => b.createdAt.localeCompare(a.createdAt) : sort === "views" ? (a, b) => (b.views?.month ?? 0) - (a.views?.month ?? 0) || (b.views?.total ?? 0) - (a.views?.total ?? 0) : (a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [rows, query, author, sort]);

  async function duplicate(id: string) {
    setCopying(id);
    setError("");
    const result = await duplicatePostAction(id).catch(() => ({ ok: false as const, error: "The server can’t be reached. Try again." }));
    if (result.ok) return router.push(`/studio/posts/${result.id}`);
    setCopying("");
    setError(result.error);
  }

  return (
    <div style={{ display: "grid", gap: "0.75rem" }}>
      {error && <p className="studio-alert studio-alert--error" role="alert">{error}</p>}
      <div className="studio-toolbar-row posts-tools">
        <input type="search" value={query} placeholder="Search titles" aria-label="Search posts" onChange={(event) => setQuery(event.target.value)} />
        {authorOptions.length > 1 && (
          <select value={author} aria-label="Filter by author" onChange={(event) => setAuthor(event.target.value)}>
            <option value="">All authors</option>
            {authorOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        )}
        <select value={sort} aria-label="Sort" onChange={(event) => setSort(event.target.value as typeof sort)}>
          <option value="updated">Recently updated</option>
          <option value="created">Newest first</option>
          <option value="title">Title A–Z</option>
          <option value="views">Most views</option>
        </select>
      </div>
      {visible.length === 0 ? (
        <p className="studio-card studio-empty">{rows.length ? "No posts match." : "No posts here yet."}</p>
      ) : (
        <div className="studio-card" style={{ padding: 0, overflowX: "auto" }}>
          <table className="studio-table">
            <thead>
              <tr><th>Title</th><th>Status</th><th>SEO</th><th>Words</th><th title="In the last 30 days. Only readers who allowed analytics are counted.">Views, 30 days</th><th>Authors</th><th>Updated</th></tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link href={`/studio/posts/${row.id}`}><strong>{row.title || "Untitled"}</strong></Link>
                    <div className="studio-hint">
                      /blog/{row.slug}
                      {row.source !== "manual" && ` · from ${row.source}`}
                      {row.featured && " · featured"}
                      {row.series && ` · ${row.series}`}
                      {row.hasPending && " · unpublished changes"}
                      {row.openComments > 0 && ` · ${row.openComments} open ${row.openComments === 1 ? "comment" : "comments"}`}
                      {" · "}
                      <button type="button" className="posts-duplicate" disabled={copying !== ""} aria-label={`Duplicate ${row.title || "untitled post"}`} onClick={() => void duplicate(row.id)}>{copying === row.id ? "Duplicating…" : "Duplicate"}</button>
                    </div>
                  </td>
                  <td><span className={`studio-badge studio-badge--${row.label}`}>{row.label}</span></td>
                  <td>
                    {row.problems > 0 ? (
                      <span className="seo-pill seo-pill--bad" title="These block publishing">{row.problems} to fix</span>
                    ) : row.warnings > 0 ? (
                      <span className="seo-pill seo-pill--warn" title="Suggestions, not required">{row.warnings} tips</span>
                    ) : <span className="seo-pill seo-pill--ok">Good</span>}
                    {row.missingAlt && <div className="studio-hint" style={{ color: "var(--studio-warn)" }}>Missing alt text</div>}
                  </td>
                  <td>{row.words.toLocaleString()}</td>
                  <td>{row.views ? <>{row.views.month.toLocaleString()}<div className="studio-hint">{row.views.total.toLocaleString()} in total</div></> : <span className="studio-hint">–</span>}</td>
                  <td>
                    {row.authors.map((item, index) => <span key={item.id}>{index === 1 ? ", with " : index > 1 ? ", " : ""}{item.name}</span>)}
                    {row.writerName && !row.authors.some((item) => item.name === row.writerName) && <div className="studio-hint">written by {row.writerName}</div>}
                  </td>
                  <td><LocalTime iso={row.updatedAt} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
